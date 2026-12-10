# Feature: `assignments`

Descubrimiento y reclamo de encargos, y el avance físico del paquete. Espejo del
módulo `matching` del backend.

Ficheros: `src/features/assignments/**`,
`src/app/(app)/viajar/[tripId]/encargos/`, `src/app/(app)/viajar/encargos/`.

---

## Piezas

| Fichero | Qué es |
|---------|--------|
| `api.ts` | `listAvailableOrders`, `claim`, `listMine`, `markReceived`, `markInTransit`, `setReceivingAddress`, `confirmPurchase` (Flujo A), `confirmDirectDelivery` (Flujos A/B), `travelerNextAction` |
| `hooks.ts` | `useAvailableOrders`, `useClaimOrder`, `useMyAssignments`, y hooks de acción (`useMarkReceived`, `useMarkInTransit`, `useConfirmPurchase`, `useConfirmDirectDelivery`, `useSetReceivingAddress`) |
| `components/available-orders.tsx` | Descubrimiento y reclamo |
| `components/assignment-board.tsx` | Encargos en curso del viajero (`EngagementCard`: progreso del flujo y siguiente paso) |
| `components/traveler-steps.ts` (+ `.test.ts`) | Pasos del encargo vistos por el viajero; reutiliza `FLOW_STEPS`/`flowStepIndex` y solo cambia el texto |
| `components/traveler-stepper.tsx`, `size-icon.ts` | Barra de progreso por pasos e icono por `sizeCategory` |

## Endpoints que consume

| Método | Ruta | Nota |
|--------|------|------|
| GET | `/trips/:tripId/available-orders` | Tope de 50 en el backend, sin paginación |
| POST | `/trips/:tripId/claim/:orderId` | El primero gana |
| GET | `/assignments` | Cursor real (`meta.nextCursor`) desde el 2026-12-10; la UI pide solo la primera página (`limit: 50`) |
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

## Polling

`useAvailableOrders` y `useMyAssignments` refrescan cada 30 s. Tiene sentido en el
descubrimiento —el viajero quiere ver encargos nuevos sin recargar—, pero es carga
constante sin pausa en segundo plano (→ FE-E9).

## Lo que muestra el board del viajero

Para cada encargo reclamado: producto, tamaño, **su pago** (`travelerReward`,
nunca la comisión), estado del pedido y del sub-flujo, señal de pedido pagado, la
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

---

## Otra deuda

| Id | Sev | Qué |
|----|-----|-----|
| R-06 | P1 | Backend resuelto el 2026-12-10: `GET /assignments` pagina con `meta.nextCursor`. `useMyAssignments` sigue con `useQuery` (primera página): deuda de UI |
| R-05 | — | El backend aplica el límite al reclamar (`403 TRAVELER_LIMIT_EXCEEDED`); la UI lo mapea. El descubrimiento todavía puede listar encargos por encima del límite |
| R-34 | P2 | La compatibilidad solo compara países: se ofrecen encargos de otra ciudad del país de destino |

**Además, no cubierto por un id:**

- El descubrimiento tiene un tope de 50 sin paginación ni ordenación
  configurable: con volumen, el viajero verá siempre los mismos encargos.
- No hay forma de **soltar** un encargo reclamado: el viajero que se arrepiente
  tiene que cancelar el viaje entero (que arrastra todos los demás encargos).
- No hay acciones del viajero centralizadas equivalentes a `buyerActions`: cada
  componente decide qué botón mostrar por su cuenta.
- Sin pruebas de componentes; `traveler-steps.test.ts` fija los pasos de cada flujo.

## Pendientes

- [x] *2026-12-10* Mapear `KYC_REQUIRED` con acceso a `/verificacion` (→ FE-E4)
- [x] *2026-12-10* Mapear `TRIP_NOT_OPEN`, `ORDER_NOT_COMPATIBLE`, `TRAVELER_LIMIT_EXCEEDED`, `BLOCKED_DOCUMENT`, `TRAVELER_PROFILE_REQUIRED`
- [ ] Paginación del board con `useInfiniteQuery` (→ R-06; la API ya la soporta).
      El descubrimiento sigue con tope de 50 en el backend
- [ ] Centralizar las acciones del viajero como espejo de invariantes, igual que
      `buyerActions`
- [ ] Pausar el polling en segundo plano
- [ ] Acción de soltar un encargo *(requiere API)*
- [ ] e2e: reclamo concurrente que confirma el mensaje de carrera
