# Feature: `admin` — consola de operación

Superficie de Operaciones. Espejo del módulo `admin` del backend (que a su vez
compone `orders`, `incidents`, `identity`, `kyc`, `payments`, `catalog` y
`reputation`).

Ficheros: `src/features/admin/**`, `src/app/(admin)/admin/**`.

> El `PLAN.md` original excluía explícitamente el panel de administración de su
> alcance. **El panel existe** y cubre todos los endpoints de administración que
> expone la API (actualizado 2026-12-10).

---

## Piezas

| Fichero | Qué es |
|---------|--------|
| `api.ts` | Esquemas Zod + llamadas + hooks de todas las áreas de administración, y el helper `adminMutation` (mensajes por código y tratamiento de `409`) |
| `operator-action.ts` (+ `.test.ts`) | Acción de Operaciones en un pedido (`operatorAction`, `awaitingBuyerPayment`); la usan la cola y el expediente |
| `access.ts` | `ADMIN_SECTIONS` (rol por sección), `requiredRoleFor` y `canAccessPath`: única fuente de acceso para la barra lateral, el guard del layout y las tarjetas de Inicio. Con prueba (`access.test.ts`) |
| `pagination.ts` | Paginación por cursor de las colas: `ADMIN_PAGE_SIZE` (50), `flattenPages`, `headCountLabel` («50+»), `collectPages` (exportaciones con tope de 2000 filas). Con prueba (`pagination.test.ts`) |
| `csv.ts` | `toCsv(rows, columns)`: RFC 4180, BOM UTF-8, protección contra inyección de fórmulas, decimales con punto; `csvFileName`. Con prueba (`csv.test.ts`) |
| `exports.ts` | Columnas de las exportaciones (pagos al viajero, reembolsos, finanzas). Con prueba (`exports.test.ts`) |
| `dashboard-cards.ts` | Tarjetas de Inicio: métricas por dominio y bloque «Pendientes» (`pendingCards`, filtrado con `canAccessPath`). Con prueba (`dashboard-cards.test.ts`) |
| `use-debounced-value.ts` | Espera de 300 ms en las búsquedas de usuarios al escribir |
| `components/admin-format.ts` | Formato de la consola: importes, fechas, flujo (`Flujo C · Entrega por hub`), roles, `flowStepLabel` (pasos que solo calcula la API de admin: `IN_TRANSIT_TO_HUB`, `BUYER_CONFIRMED_DELIVERY`, `ORDER_COMPLETED`), `orderBadgeStatus`/`orderStep` (un estado de excepción manda sobre el sub-flujo). Con prueba (`admin-format.test.ts`) |
| `components/admin-ui.tsx` | Presentación compartida: `SectionCard`, `QueueSection` (recuento numérico o «50+»), `TableCard`, `StatusPill`, `FlowStepBadge`, `KycStatusBadge`, `UserStatusBadge`, `RoleBadges`, `PersonAvatar` |
| `components/load-more.tsx` | Pie de cola: filas cargadas, «Hay más resultados» / «Listado completo» y «Cargar más» |
| `components/export-csv-button.tsx` | «Exportar CSV»: recorre todas las páginas (tope 2000), descarga y avisa si se alcanzó el tope |
| `components/copy-button.tsx` | `CopyButton` / `CopyableValue`: botón de icono «Copiar …» con aviso «Copiado» |
| `components/procurement-dialog.tsx` | Confirmación de «Registrar compra» (cola y expediente) |
| `components/hub-reception-dialog.tsx` | Confirmación de «Confirmar recepción en hub» con resumen de efectos y calificación opcional (cola y expediente) |
| `components/document-fields.tsx` | Campos de país, tipo y número de documento (blocklist y búsqueda de usuarios) |
| `components/dashboard.tsx` | Inicio: resumen de pedidos y de moderación |
| `components/admin-order-detail.tsx` | Expediente del pedido |
| `components/kyc-queue.tsx`, `kyc-case-detail.tsx` | Cola de revisión KYC y expediente con visor de artefactos y decisión |
| `components/blocklist-manager.tsx` | Blocklist de documentos |
| `components/user-profile.tsx` | Ficha de usuario: suspender / reactivar con motivo, historial de moderación |
| `components/traveler-risk-profile.tsx` | Perfil de riesgo del viajero y ajuste de límite |
| `components/team-roles.tsx` | Asignación de roles de equipo |
| `app/(admin)/admin/layout.tsx` | Shell con barra lateral desde `xl` y barra superior con panel lateral (`Sheet`) por debajo; cada sección se filtra por rol con `canAccessPath` (`access.ts`) |

Componente genérico usado por la consola: `components/feedback/confirm-dialog.tsx`
(`ConfirmDialog`: título, descripción, detalles etiqueta/valor, contenido extra,
botón de confirmar con el verbo de la acción, variante destructiva, estado
pendiente; foco inicial en «Cancelar»; no se cierra mientras está pendiente).

`api.ts` concentra esquemas y hooks de todas las áreas y es el fichero más grande
de `features/`: conviene dividirlo por área.

## Pantallas

Etiquetas de navegación (2026-12-10): Pedidos (`/admin/operacion`), Finanzas
(`/admin/dinero`), Pagos y reembolsos (`/admin/payouts`), Verificación KYC,
Documentos bloqueados (`/admin/blocklist`), Productos recomendados
(`/admin/curaduria`). Los `href` no cambiaron. Colas en `Table` desde `lg` y en
`ListCard` por debajo.

| Ruta | Qué hace | Rol requerido | Estado |
|------|----------|---------------|--------|
| `/admin` | Bloque «Pendientes» (pagos al viajero, reembolsos, disputas abiertas, KYC, pedidos con acción pendiente; solo las colas del rol) + resumen de pedidos y de moderación | Cualquier rol de equipo | ✅ |
| `/admin/operacion` | Cola de pedidos con acciones operativas; «Cargar más»; `?accion=pendiente` abre el filtro de acción pendiente | `OPS_AGENT` | ✅ |
| `/admin/operacion/[orderId]` | Expediente con timeline | `OPS_AGENT` | ✅ |
| `/admin/dinero` | Pedidos con desglose completo; filtro por estado (incluye `EXPIRED`); «Cargar más»; «Exportar CSV» | `ADMIN` | ✅ |
| `/admin/payouts` | Payouts y reembolsos, marcar ejecutados con confirmación; «Cargar más»; «Exportar CSV» por sección | `ADMIN` | ✅ |
| `/admin/disputas` | Cola y resolución; «Cargar más» | `SOPORTE_DISPUTAS` | ⚠️ mínima (limitación del backend) |
| `/admin/kyc` | Cola de expedientes KYC (FIFO por envío); «Cargar más» | `RIESGO_LEGAL` | ✅ |
| `/admin/kyc/[caseId]` | Expediente, artefactos (URL firmada) y decisión con motivo | `RIESGO_LEGAL` | ✅ |
| `/admin/blocklist` | Búsqueda por documento, bloqueo con motivo, desbloqueo; «Cargar más» en el listado | `RIESGO_LEGAL` | ✅ |
| `/admin/usuarios` | Búsqueda por texto (con espera de 300 ms) o por documento (coincidencia exacta); «Cargar más» | `RIESGO_LEGAL` | ✅ |
| `/admin/usuarios/[id]` | Ficha: suspender (motivo obligatorio), reactivar (motivo opcional), historial | `RIESGO_LEGAL` | ✅ |
| `/admin/viajeros/[travelerProfileId]` | Perfil de riesgo y ajuste de límite con motivo | `RIESGO_LEGAL` (sin entrada en la barra lateral; registrada en `ADMIN_SECTIONS`) | ✅ |
| `/admin/configuracion` | Cambio del flujo de cumplimiento activo | `ADMIN` | ✅ |
| `/admin/curaduria` | Alta y retirada de productos (retirada con confirmación) | `ADMIN` | 🚧 |
| `/admin/equipo` | Roles de equipo por usuario; «Cargar más» | `ADMIN` | ✅ |

`ADMIN` ve todas las secciones. El filtro por rol del layout es de
**navegación**; la autoridad es el backend (`@Roles(...)` en cada endpoint).

## Endpoints que consume (34)

Sin endpoints nuevos el 2026-12-10: las colas pasan a leer `meta.nextCursor` y el
diálogo de reembolso reutiliza `GET /admin/orders/:id`.

| Área | Endpoints |
|------|-----------|
| Resumen | `GET /admin/dashboard/orders-summary`, `GET /admin/dashboard/moderation-summary` |
| Pedidos | `GET /admin/orders?status=` (enum validado, R-15), `GET /admin/orders/:id`, `register-procurement`, `register-tracking`, `confirm-hub-reception`, `dispatch-to-buyer` |
| Dinero | `GET /admin/payouts`, `GET /admin/refunds`, `POST /admin/payouts/:paymentId/mark-paid`, `POST /admin/payments/:paymentId/mark-refunded` |
| Disputas | `GET /admin/disputes`, `POST /admin/disputes/:id/resolve` |
| KYC | `GET /admin/kyc/cases`, `GET /admin/kyc/cases/:id`, `GET …/artifacts/:artifactId/view-url`, `POST /admin/kyc/cases/:id/decision` |
| Blocklist | `GET /admin/identity/blocklist`, `POST /admin/identity/blocklist/search` (cuerpo `{ document }`, R-19), `POST /admin/identity/blocklist`, `POST /admin/identity/blocklist/:id/unblock` |
| Usuarios | `GET /admin/users?q=`, `POST /admin/users/search-by-document` (cuerpo `{ document }`, R-19), `GET /admin/users/:id`, `suspend`, `reactivate`, `PUT /admin/users/:id/roles` |
| Viajeros | `GET /admin/travelers/:id/risk-profile`, `POST /admin/travelers/:id/limit-override` |
| Configuración | `GET` y `POST /admin/settings/fulfillment-flow` |
| Curaduría | `POST /admin/recommended-products`, `POST /admin/recommended-products/:id/deactivate` |

## Paginación de las colas (2026-12-10)

Todas las colas usan `apiGetWithMeta` + `useInfiniteQuery` (`useAdminList` en
`api.ts`) con páginas de 50 y «Cargar más» (`LoadMore`). Las claves quedan bajo
los prefijos que invalidan las mutaciones:

| Cola | Clave | Invalidada por |
|------|-------|----------------|
| Pedidos (`operacion`, `dinero`, `equipo` no) | `["admin","orders","list",status]` | `["admin","orders"]`, `["admin"]` |
| Pagos al viajero | `["admin","payouts","list",status]` | `["admin","payouts"]` |
| Reembolsos | `["admin","refunds","list"]` | `["admin","refunds"]` |
| Disputas | `["admin","disputes","list",status]` | `["admin"]` |
| KYC | `["admin","kyc","queue"]` | `["admin","kyc"]` |
| Documentos bloqueados | `["admin","identity","blocklist","list",doc]` | `["admin","identity","blocklist"]` |
| Usuarios (`usuarios`, `equipo`) | `["admin","users","list",q,doc]` | `["admin","users"]` |

Recuentos de Inicio: solo la primera página (`usePayoutsHead`, `useRefundsHead`,
`useDisputesHead`, claves `[…,"head",…]` bajo los mismos prefijos); con
`nextCursor`, «50+». La API no da totales.

Las búsquedas exactas por documento (`POST /admin/users/search-by-document`,
`POST /admin/identity/blocklist/search`) **no aceptan cursor** (el cuerpo solo
admite `document`; tope fijo de 50 y coincidencia exacta por huella, a lo sumo
un registro activo): se tratan como una única página.

En `/admin/operacion` los filtros de flujo, estado y acción son de cliente:
aplican a lo cargado. El recuento dice «N de M+ pedidos» y, si un filtro no
encuentra nada y quedan páginas, el estado vacío lo dice y ofrece «Cargar más».
`/admin/dinero` suma los totales de lo cargado y lo indica en la nota.

## Exportación CSV

| Pantalla | Botón | Fichero | Origen |
|----------|-------|---------|--------|
| Pagos y reembolsos › Pagos pendientes a viajeros | Exportar CSV | `pagos-al-viajero-YYYY-MM-DD.csv` | `GET /admin/payouts?status=DUE` |
| Pagos y reembolsos › Reembolsos pendientes | Exportar CSV | `reembolsos-pendientes-YYYY-MM-DD.csv` | `GET /admin/refunds` |
| Pagos y reembolsos › Historial de pagos | Exportar CSV | `pagos-al-viajero-historial-YYYY-MM-DD.csv` | `GET /admin/payouts?status=PAID_OUT` |
| Finanzas | Exportar CSV | `finanzas-YYYY-MM-DD.csv` o `finanzas-<estado>-YYYY-MM-DD.csv` | `GET /admin/orders?status=` |

Recorre todas las páginas de 100 con tope de 2000 filas (aviso si se alcanza).
Solo columnas que la API devuelve; fechas en ISO 8601 UTC; importes con dos
decimales y punto. Las celdas de texto que empiezan por `=`, `+`, `-`, `@`,
tabulador o retorno de carro llevan `'` delante: por eso el teléfono del viajero
sale como `'+503 …` (protección contra inyección de fórmulas).

**Búsqueda por documento (R-19):** el número de documento nunca viaja en la query
string. `useAdminUsers(q, document?)` y `useBlocklist(document?)` usan el
`POST …/search` cuando hay documento completo, y el `GET` sin documento en caso
contrario.

## Confirmaciones (2026-12-10)

Acciones de dinero o irreversibles con `ConfirmDialog`; el botón de confirmar
repite el verbo y los argumentos de `mutate` no cambiaron:

| Acción | Detalles que muestra |
|--------|----------------------|
| Marcar como pagado | Viajero, teléfono, pedido, importe |
| Marcar como reembolsado | Comprador y pedido (de `GET /admin/orders/:id` al abrir: `GET /admin/refunds` no los trae), importe |
| Registrar compra (cola y expediente) | Producto, precio estimado, comprador. Sin enlace del producto: la API de admin no devuelve `productUrl` |
| Confirmar recepción en hub (cola y expediente) | Viajero, pago al viajero, efecto (pedido a «Listo para entrega», pago liberado), calificación opcional |
| Retirar producto recomendado | Producto, tamaño, precio estimado (variante destructiva) |

## Copiar al portapapeles

`CopyButton` junto al ID del pedido y a los correos del comprador y del viajero
(expediente del pedido), al correo del usuario (ficha) y al correo del viajero
(expediente KYC). El número de guía no se puede copiar: la API de admin no lo
devuelve.

## Acciones operativas sobre el pedido

Desde `/admin/operacion`, según el flujo y el sub-estado:

| Acción | Endpoint | Efecto |
|--------|----------|--------|
| Registrar compra | `POST /admin/orders/:id/register-procurement` | Sub-flujo → `PURCHASED` |
| Registrar tracking | `POST /admin/orders/:id/register-tracking` | Sub-flujo → `TRACKING_REGISTERED` |
| Confirmar recepción en el punto | `POST /admin/orders/:id/confirm-hub-reception` | Pedido → `READY_FOR_DELIVERY`, **libera el payout**, y opcionalmente puntúa al viajero |
| Despachar al comprador | `POST /admin/orders/:id/dispatch-to-buyer` | Sub-flujo → `DISPATCHED_TO_BUYER` |

`confirm-hub-reception` es la acción con más consecuencias del sistema: cambia el
estado del pedido, libera dinero y afecta la reputación del viajero. Desde el
2026-12-10 pasa siempre por confirmación con resumen de efectos, también desde la
cola.

`register-procurement` exige el servicio pagado por el comprador (R-52, backend
`cc2319a`). Desde el 2026-12-10 cada pedido de admin trae `servicePaid`, y la regla
de qué acción le toca a Operaciones vive en `features/admin/operator-action.ts`
(con pruebas), compartida por la cola y el expediente:

| Situación | Cola y expediente |
|-----------|-------------------|
| Compra por registrar y `servicePaid = true` | Botón «Registrar compra» |
| Compra por registrar y `servicePaid = false` | Texto «Pago del comprador pendiente», sin botón; no cuenta como acción pendiente |
| `servicePaid` ausente (API anterior) | Botón «Registrar compra»; el `409` avisa |

El backend aplica la misma regla en `orders-summary.pendingActionCount`, así que la
tarjeta «Pedidos con acción pendiente» de Inicio y el filtro de la cola coinciden.
`409 PAYMENT_REQUIRED` sigue mapeado («El comprador no ha pagado el servicio.
Registra la compra cuando el pago esté confirmado.», con invalidación) para la
carrera en la que el dato de la cola está desactualizado.

## Errores manejados

`adminMutation(fn, mensajeÉxito, invalidar, mensajesPorCódigo)`:

| Caso | Tratamiento |
|------|-------------|
| Código presente en `mensajesPorCódigo` | Toast con ese mensaje e invalidación (hoy: decisión KYC y `PAYMENT_REQUIRED` en `register-procurement`) |
| Cualquier `409` | "El registro cambió de estado. Se actualizó la información." e invalidación |
| Otro | "No se pudo completar la acción." |

Decisión KYC (`useDecideKycCase`): `KYC_CASE_ALREADY_RESOLVED` (R-18, el
expediente ya tiene decisión final), `KYC_ARTIFACTS_REQUIRED`, `REASON_REQUIRED`.
El expediente con decisión final muestra "Expediente con decisión final. No
admite nuevas decisiones." y oculta el formulario.

## Esta es la única superficie que ve el dinero completo

`AdminOrder` incluye `estimatedPriceAmount`, `travelerRewardAmount`,
`platformFeeAmount` y `buyerTotalAmount`, además de correo del comprador y del
viajero, y teléfono del viajero en los payouts.

**Es correcto y es deliberado**: Operaciones necesita el desglose para operar y el
contacto para ejecutar pagos. Pero implica dos cosas:

1. Nunca reutilizar un componente de administración en una pantalla de usuario.
2. La comprobación de rol de esta sección es lo único que separa esa información
   del resto de la app en el cliente. (En el servidor la protegen los
   `@Roles(...)`, que son la autoridad real.)

## Límite del viajero (R-05)

El backend aplica el límite al reclamar: `POST /trips/:tripId/claim/:orderId`
devuelve `403 TRAVELER_LIMIT_EXCEEDED` cuando el valor del encargo supera el
límite vigente. La pantalla de ajuste de límite, por tanto, configura un control
activo. El mensaje al viajero está en `features/assignments/hooks.ts`.

## Deuda y riesgos

| Id | Sev | Qué |
|----|-----|-----|
| R-06 / R-45 | — | Resuelto en la UI el 2026-12-10: todas las colas cargan más páginas con `meta.nextCursor` |
| R-15 | — | Resuelto en el backend: el filtro `status` se valida. La UI solo envía valores de `OrderStatus` |

**Además, no cubierto por un id:**

- Filtros de `/admin/operacion` de cliente sobre lo cargado (la API solo filtra
  por `status` del backbone y no busca por texto: ver propuestas).
- Sin colas ordenadas por **urgencia** ni señal de holgura crítica frente a la
  fecha de viaje: el operador no sabe qué atender primero.
- La resolución de disputas no tiene evidencia ni resultado estructurado
  (limitación del backend, → R-23).
- Curaduría: sin edición, sin reactivación, sin ver inactivos.
- `/admin/viajeros/[travelerProfileId]` no tiene entrada en la barra lateral; se
  llega desde la ficha de usuario y desde el expediente KYC. Hasta el 2026-12-10
  el layout la gateaba como `ADMIN` por omisión y un usuario `RIESGO_LEGAL` (el
  rol que exige el backend) veía "acceso restringido". Hoy el rol de cada sección,
  con o sin entrada en la barra lateral, vive en `ADMIN_SECTIONS`
  (`features/admin/access.ts`, con pruebas).
- Sin componente `pagination` en el design system; las colas usan `Table`
  (`components/ui/table.tsx`) y «Cargar más» (`components/load-more.tsx`).
- Sin pruebas de componentes (sí de `csv`, `pagination`, `access`, `exports`,
  `dashboard-cards`, `admin-format` y `operator-action`).

### Propuestas que necesitan backend

| Función | Qué haría falta |
|---------|-----------------|
| Búsqueda en la cola de pedidos | `GET /admin/orders?q=` (producto, correo del comprador o del viajero, id) con cursor. Hoy el DTO solo acepta `status`, `limit` y `cursor`; buscar en cliente sobre una página parcial sería engañoso |
| Comprador y producto en reembolsos | `buyerEmail` y `productName` en `RefundRow` (`GET /admin/refunds`): hoy el diálogo los lee del pedido y la tabla no los muestra |
| Enlace del producto al registrar la compra | `productUrl` en `AdminOrderRow` / `AdminOrderDetailRow` |
| Número de guía en el expediente | `trackingNumber` en `AdminOrderDetailRow` (para copiarlo y para seguimiento) |
| Recuentos exactos en Inicio | `total` en `meta` o contadores de payouts `DUE`, reembolsos y disputas `OPEN` en un endpoint de resumen (hoy «50+») |
| Datos de pago del viajero en la exportación | Banco/cuenta del viajero en `PayoutRow` (hoy solo nombre y teléfono) |

Resueltas en el backend el 2026-12-10: `servicePaid` en los pedidos (ver arriba) y
el `flowStep` de los pedidos en excepción (R-54: `flowStepFor` devuelve
`CANCELLED`, `EXPIRED`, `DISPUTED` o `DELIVERY_FAILED`; `orderStep` en la UI queda
como defensa para una API anterior).

## Pendientes

- [x] *2026-12-10* Cola KYC con visor de artefactos y decisión con motivo (ya existía; se añadieron los códigos de R-18)
- [x] *2026-12-10* Blocklist de documentos con búsqueda por cuerpo (R-19)
- [x] *2026-12-10* Búsqueda de usuarios por documento por cuerpo (R-19)
- [x] Perfil de riesgo del viajero y ajuste de límite (R-05 aplicado en el backend)
- [x] Motivo obligatorio al suspender
- [x] *2026-12-10* Paginación en todas las colas con `apiGetWithMeta` + `useInfiniteQuery` (→ R-06)
- [ ] Ordenación por urgencia y señal de holgura crítica *(requiere API)*
- [ ] Curaduría: edición, reactivación, listado de inactivos *(requiere API)*
- [ ] Dividir `api.ts` por área
- [x] *2026-12-10* Colas con `Table` y navegación móvil con `Sheet`
- [ ] Componente `pagination` en el design system
- [x] *2026-12-10* Confirmación explícita en `confirm-hub-reception` desde la cola, y en marcar pagado, marcar reembolsado, registrar compra y retirar producto
- [x] *2026-12-10* Exportación a CSV de pagos al viajero, reembolsos e historial, y de Finanzas
- [x] *2026-12-10* Bloque «Pendientes» en Inicio y copiar al portapapeles en las fichas
- [ ] Búsqueda en la cola de pedidos *(requiere `GET /admin/orders?q=`)*
- [ ] Dashboard de KPI y consulta de auditoría *(requieren API)*
