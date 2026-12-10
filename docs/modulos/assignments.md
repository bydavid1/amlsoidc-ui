# Feature: `assignments`

Descubrimiento y reclamo de encargos, y el avance físico del paquete. Espejo del
módulo `matching` del backend.

Ficheros: `src/features/assignments/**`,
`src/app/(app)/viajar/[tripId]/encargos/`, `src/app/(app)/viajar/encargos/`.

---

## Piezas

| Fichero | Qué es |
|---------|--------|
| `api.ts` | `listAvailableOrders`, `claim`, `listMine` (cursor, `CursorPage`), `markReceived`, `markInTransit`, `setReceivingAddress`, `confirmPurchase` (Flujo A), `confirmDirectDelivery` (Flujos A/B), `travelerNextAction` |
| `hooks.ts` | `useAvailableOrders`, `useClaimOrder`, `useMyAssignments` (`useInfiniteQuery`, páginas de 50, `data` = lista aplanada), y hooks de acción (`useMarkReceived`, `useMarkInTransit`, `useConfirmPurchase`, `useConfirmDirectDelivery`, `useSetReceivingAddress`) |
| `earnings.ts` (+ `.test.ts`) | `travelerWorkState`, `summarizeTravelerEarnings`, `groupAssignmentsByWorkState`, `loadedCountLabel`: situación del encargo según el trabajo del viajero y resumen de pagos. Sin React |
| `sort-available.ts` (+ `.test.ts`) | `sortAvailableOrders` y opciones de «Ordenar por» de los disponibles. Sin React |
| `components/available-orders.tsx` | Descubrimiento y reclamo, con «Ordenar por» y fecha límite en cada fila |
| `components/assignment-board.tsx` | Encargos del viajero: resumen de pagos, pestañas «En curso» / «Completados» / «Cancelados», «Cargar más» (`EngagementCard`: progreso del flujo y siguiente paso) |
| `components/earnings-summary.tsx` | `StatCard` «Pago por encargos en curso», «Pendiente de pago» y «Pagado»; con una API sin `payoutStatus`, «Pago por encargos completados» |
| `components/traveler-steps.ts` (+ `.test.ts`) | Pasos del encargo vistos por el viajero; reutiliza `FLOW_STEPS`/`flowStepIndex` y solo cambia el texto |
| `components/traveler-stepper.tsx`, `size-icon.ts` | Barra de progreso por pasos e icono por `sizeCategory` |

## Endpoints que consume

| Método | Ruta | Nota |
|--------|------|------|
| GET | `/trips/:tripId/available-orders` | Tope de 50 en el backend, sin paginación ni orden; la UI ordena en cliente |
| POST | `/trips/:tripId/claim/:orderId` | El primero gana |
| GET | `/assignments` | Cursor real (`meta.nextCursor`). La UI pagina con `useInfiniteQuery` (`limit: 50`, «Cargar más») desde el 2026-12-10 (fase 2) |
| POST | `/assignments/:id/mark-received` | |
| POST | `/assignments/:id/mark-in-transit` | |
| POST | `/assignments/:id/set-receiving-address` | La dirección solo la ve Operaciones (R-30) |
| POST | `/assignments/:id/confirm-purchase` | Flujo A: el viajero compra con su dinero |
| POST | `/assignments/:id/confirm-direct-delivery` | Flujos A/B: entrega directa al comprador |

## El modelo: el viajero elige

```
1. El viaje tiene que estar OPEN
2. Ver los encargos compatibles: mismo corredor, fecha compatible,
   excluyendo los propios
3. Reclamar → el primero gana
```

**No hay asignación automática, ni scoring, ni ventana de aceptación.** Si ves
copy que diga lo contrario, está desactualizado (→ R-27).

## Errores del reclamo

| `code` | Tratamiento |
|--------|-------------|
| `KYC_REQUIRED` | "Verificación de identidad requerida para reclamar el primer encargo." con acción **Verificar identidad** → `/verificacion` |
| `TRAVELER_LIMIT_EXCEEDED` | El valor del encargo supera el límite del viajero (R-05); invalida los disponibles |
| `BLOCKED_DOCUMENT` | Documento no habilitado; contactar a soporte |
| `TRAVELER_PROFILE_REQUIRED` | Activar el perfil de viajero |
| `TRIP_NOT_OPEN` | El viaje debe estar publicado; invalida viajes |
| `ORDER_ALREADY_TAKEN` | "Otro viajero reclamó este encargo primero." e invalidación |
| `ORDER_NOT_COMPATIBLE` | Ruta o fecha no compatible; invalidación |
| Otro `409` | "Este encargo ya no está disponible." e invalidación |

La carrera del reclamo es **esperada** en este modelo (el backend la resuelve con
un índice único parcial en PostgreSQL), no es un error del sistema.

Las acciones sobre un encargo reclamado (`useAssignmentAction`) mapean
`PAYMENT_REQUIRED`, `RECEIVING_ADDRESS_MISSING` y cualquier `409` (avisa e
invalida).

## Paginación de los encargos del viajero (R-06 en la UI, 2026-12-10)

`useMyAssignments` usa `apiGetWithMeta` + `useInfiniteQuery` con la clave
`["assignments", "mine", "pages"]`: cuelga de `["assignments"]`, así que todas
las invalidaciones existentes (reclamo, acciones, cerrar o cancelar viaje) la
refrescan con todas sus páginas. Un `select` aplana las páginas (sin repetidos),
de modo que `data` sigue siendo `Assignment[]`.

La página es de **50**, el mismo tope que tenía la consulta sin paginar, para no
cambiar los conteos que salen de la primera página. Consumidores y qué hacen con
`hasNextPage`:

| Consumidor | Uso |
|------------|-----|
| `AssignmentBoard` (`/viajar/encargos`) | Pestañas y resumen sobre lo cargado; conteos «50+» y botón «Cargar más» al final |
| `/viajar/[tripId]/encargos` | Insignia de reclamados «N+» y «Cargar más» bajo la lista del viaje |
| `TripList` (`/viajar`) | Carga por viaje; el diálogo de cancelar muestra «N+» (`claimedCountPartial`) |
| `KycClaimNotice` | No avisa si quedan páginas: no puede afirmar que sea el primer reclamo |

## Resumen de pagos (2026-12-10)

Arriba de la lista, dos `StatCard` con la suma de `travelerRewardAmount` (su pago,
nunca la comisión) y el número de encargos de cada grupo. La regla vive en
`earnings.ts`, con pruebas:

| Grupo | Criterio (`status = ACCEPTED`) |
|-------|--------------------------------|
| En curso | `ASSIGNED`, `SOURCING`, `IN_TRANSIT`; y `READY_FOR_DELIVERY` en Flujos A y B |
| Completado | Flujo C: `READY_FOR_DELIVERY`, `DELIVERED`, `COMPLETED` (el hub recibió el paquete). Flujos A y B: `DELIVERED`, `COMPLETED` |
| Con incidencia (fuera de las sumas) | `DISPUTED`, `DELIVERY_FAILED` o estado desconocido; el hint de «en curso» lo indica |
| Cancelado (no cuenta) | Asignación no aceptada, o pedido `CANCELLED`/`EXPIRED` |

«Completado» es el momento en que el backend pasa el payout a `DUE`
(`payments.service.ts`, `onOrderStatusChanged`). Si quedan páginas, el componente
indica que los totales son de los encargos cargados.

### Estado del pago al viajero (2026-12-10)

`GET /assignments` devuelve `payoutStatus` (`NOT_DUE` / `DUE` / `PAID_OUT`) y
`payoutAt` de la asignación vigente; `null` en asignaciones no vigentes o sin
cobro. Con ellos el resumen separa los completados en dos tarjetas:

| Tarjeta | Criterio |
|---------|----------|
| Pendiente de pago | Completado y `payoutStatus` distinto de `PAID_OUT` |
| Pagado | Completado y `payoutStatus = PAID_OUT` |

Cada fila muestra además, bajo «Tu pago», «Pendiente de pago» (`DUE`) o
«Pagado el {fecha}» (`PAID_OUT`, con `payoutAt`).

Los dos campos son **opcionales** en el esquema Zod: si la API no los envía
(versión anterior), `payoutKnown` es `false` y el resumen vuelve a la tarjeta única
«Pago por encargos completados», sin afirmar nada sobre el pago. El chip de pago
del comprador pasó a «Pago del comprador confirmado» para no confundirlo con el
pago al viajero.

Las pestañas usan el mismo criterio: «En curso» (en curso + con incidencia),
«Completados» y «Cancelados».

## Ordenación de los disponibles (2026-12-10)

`Select size="sm"` «Ordenar por» (visible con más de un encargo): «Más recientes»
(por defecto), «Mayor pago» y «Fecha límite más próxima» (los encargos sin fecha
van al final). Es en cliente sobre la lista recibida (`sortAvailableOrders`). Cada
fila muestra la fecha límite con `formatDay` o «Sin fecha límite».

## Polling

`useAvailableOrders` y `useMyAssignments` refrescan cada 30 s. Tiene sentido en el
descubrimiento: el viajero ve encargos nuevos sin recargar. TanStack Query 5 no
ejecuta `refetchInterval` con la pestaña en segundo plano
(`refetchIntervalInBackground: false` por defecto), así que la carga se limita a
pestañas visibles (→ FE-E9, mitigado 2026-12-10).

## Lo que muestra el board del viajero

Para cada encargo reclamado: producto, tamaño, **su pago** (`travelerReward`,
nunca la comisión) y el estado de ese pago, estado del pedido y del sub-flujo, señal de pago del comprador, la
dirección de recepción registrada, el **progreso por pasos de su flujo** (A, B o C)
y un panel con el siguiente paso: «Acción requerida» con su botón, o «En espera»
cuando le toca actuar a otra parte (`travelerNextAction`). El diálogo de dirección
indica que solo la ve Operaciones; el comprador no tiene acceso a ella (R-30).

Muestra también `NEXT_PUBLIC_HUB_ADDRESS` cuando está definida: la dirección del
punto de consolidación donde el viajero debe entregar.

La regla de visibilidad se respeta: el viajero **solo** ve su pago.

---

## Gate de KYC (FE-E4, resuelto 2026-12-10)

`403 KYC_REQUIRED` está mapeado con un mensaje explícito y un acceso directo a
`/verificacion`, donde el viajero envía o reenvía su expediente
([kyc.md](kyc.md)). La pestaña **Verificación** del espacio de viajar da acceso
permanente a la misma pantalla.

Desde el 2026-12-10 hay además un aviso preventivo (`KycClaimNotice`) en
`/viajar` y en los encargos de un viaje publicado; ver [kyc.md](kyc.md).

---

## Otra deuda

| Id | Sev | Qué |
|----|-----|-----|
| R-06 | — | Resuelto en la UI el 2026-12-10: `useMyAssignments` pagina con `useInfiniteQuery` y «Cargar más». Los conteos y sumas cubren lo cargado e indican «N+» |
| R-05 | — | El backend aplica el límite al reclamar (`403 TRAVELER_LIMIT_EXCEEDED`); la UI lo mapea. El descubrimiento todavía puede listar encargos por encima del límite |
| R-34 | — | Cerrado el 2026-12-10: el backend rechaza un viaje cuya ciudad no pertenece al país de destino (`422 CITY_NOT_IN_DESTINATION_COUNTRY`). La compatibilidad sigue comparando países por decisión de producto (PD-15 en `docs/proyecto/08-decisiones-de-producto.md`) |

**Además, no cubierto por un id:**

- El descubrimiento tiene un tope de 50 sin paginación ni orden en la API: la
  UI ordena en cliente lo recibido, pero con volumen el viajero verá siempre
  los mismos 50 encargos.
- `TripList` cuenta «encargos en curso» por viaje sobre lo cargado, sin «N+».
- No hay forma de **soltar** un encargo reclamado: el viajero que se arrepiente
  tiene que cancelar el viaje entero (que arrastra todos los demás encargos).
- No hay acciones del viajero centralizadas equivalentes a `buyerActions`: cada
  componente decide qué botón mostrar por su cuenta.
- Sin pruebas de componentes; `traveler-steps.test.ts` fija los pasos de cada
  flujo, `earnings.test.ts` el resumen y los grupos, y `sort-available.test.ts`
  la ordenación.

## Pendientes

- [x] *2026-12-10* Mapear `KYC_REQUIRED` con acceso a `/verificacion` (→ FE-E4)
- [x] *2026-12-10* Mapear `TRIP_NOT_OPEN`, `ORDER_NOT_COMPATIBLE`, `TRAVELER_LIMIT_EXCEEDED`, `BLOCKED_DOCUMENT`, `TRAVELER_PROFILE_REQUIRED`
- [x] *2026-12-10* Paginación del board con `useInfiniteQuery` (→ R-06).
      El descubrimiento sigue con tope de 50 en el backend
- [x] *2026-12-10* Resumen de pagos del viajero (en curso / completados)
- [x] *2026-12-10* Ordenación en cliente de los encargos disponibles
- [x] *2026-12-10* Estado del pago al viajero en el resumen y en cada fila (`payoutStatus`, `payoutAt`)
- [ ] Centralizar las acciones del viajero como espejo de invariantes, igual que
      `buyerActions`
- [x] *2026-12-10* Polling en segundo plano: TanStack Query 5 ya lo pausa (FE-E9)
- [ ] Acción de soltar un encargo *(requiere API)*
- [ ] e2e: reclamo concurrente que confirma el mensaje de carrera
