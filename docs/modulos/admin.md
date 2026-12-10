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
| `roles.ts` | `TEAM_ROLES` y etiquetas de los roles de equipo |
| `components/admin-format.ts` | Formato de la consola: importes, fechas, flujo (`Flujo C · Entrega por hub`), roles. Con prueba (`admin-format.test.ts`) |
| `components/admin-ui.tsx` | Presentación compartida: `SectionCard`, `QueueSection`, `TableCard`, `StatusPill`, `KycStatusBadge`, `UserStatusBadge`, `RoleBadges`, `PersonAvatar` |
| `components/document-fields.tsx` | Campos de país, tipo y número de documento (blocklist y búsqueda de usuarios) |
| `components/dashboard.tsx` | Inicio: resumen de pedidos y de moderación |
| `components/admin-order-detail.tsx` | Expediente del pedido |
| `components/kyc-queue.tsx`, `kyc-case-detail.tsx` | Cola de revisión KYC y expediente con visor de artefactos y decisión |
| `components/blocklist-manager.tsx` | Blocklist de documentos |
| `components/user-profile.tsx` | Ficha de usuario: suspender / reactivar con motivo, historial de moderación |
| `components/traveler-risk-profile.tsx` | Perfil de riesgo del viajero y ajuste de límite |
| `components/team-roles.tsx` | Asignación de roles de equipo |
| `app/(admin)/admin/layout.tsx` | Shell con barra lateral desde `xl` y barra superior con panel lateral (`Sheet`) por debajo; cada sección se filtra por rol |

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
| `/admin` | Resumen de pedidos y de moderación | Cualquier rol de equipo | ✅ |
| `/admin/operacion` | Cola de pedidos con acciones operativas | `OPS_AGENT` | ⚠️ solo primera página (R-06) |
| `/admin/operacion/[orderId]` | Expediente con timeline | `OPS_AGENT` | ✅ |
| `/admin/dinero` | Pedidos con desglose completo; filtro por estado (incluye `EXPIRED`) | `ADMIN` | ⚠️ solo primera página |
| `/admin/payouts` | Payouts y reembolsos, marcar ejecutados | `ADMIN` | ⚠️ solo primera página |
| `/admin/disputas` | Cola y resolución | `SOPORTE_DISPUTAS` | ⚠️ mínima (limitación del backend) |
| `/admin/kyc` | Cola de expedientes KYC | `RIESGO_LEGAL` | ✅ |
| `/admin/kyc/[caseId]` | Expediente, artefactos (URL firmada) y decisión con motivo | `RIESGO_LEGAL` | ✅ |
| `/admin/blocklist` | Búsqueda por documento, bloqueo con motivo, desbloqueo | `RIESGO_LEGAL` | ✅ |
| `/admin/usuarios` | Búsqueda por texto o por documento (coincidencia exacta) | `RIESGO_LEGAL` | ✅ |
| `/admin/usuarios/[id]` | Ficha: suspender (motivo obligatorio), reactivar (motivo opcional), historial | `RIESGO_LEGAL` | ✅ |
| `/admin/viajeros/[travelerProfileId]` | Perfil de riesgo y ajuste de límite con motivo | `RIESGO_LEGAL` (sin entrada en la barra lateral; `HIDDEN_SECTIONS` del layout) | ✅ |
| `/admin/configuracion` | Cambio del flujo de cumplimiento activo | `ADMIN` | ✅ |
| `/admin/curaduria` | Alta y desactivación de productos | `ADMIN` | 🚧 |
| `/admin/equipo` | Roles de equipo por usuario | `ADMIN` | ✅ |

`ADMIN` ve todas las secciones. El filtro por rol del layout es de
**navegación**; la autoridad es el backend (`@Roles(...)` en cada endpoint).

## Endpoints que consume (34)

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

**Búsqueda por documento (R-19):** el número de documento nunca viaja en la query
string. `useAdminUsers(q, document?)` y `useBlocklist(document?)` usan el
`POST …/search` cuando hay documento completo, y el `GET` sin documento en caso
contrario.

## Acciones operativas sobre el pedido

Desde `/admin/operacion`, según el flujo y el sub-estado:

| Acción | Endpoint | Efecto |
|--------|----------|--------|
| Registrar compra | `POST /admin/orders/:id/register-procurement` | Sub-flujo → `PURCHASED` |
| Registrar tracking | `POST /admin/orders/:id/register-tracking` | Sub-flujo → `TRACKING_REGISTERED` |
| Confirmar recepción en el punto | `POST /admin/orders/:id/confirm-hub-reception` | Pedido → `READY_FOR_DELIVERY`, **libera el payout**, y opcionalmente puntúa al viajero |
| Despachar al comprador | `POST /admin/orders/:id/dispatch-to-buyer` | Sub-flujo → `DISPATCHED_TO_BUYER` |

`confirm-hub-reception` es la acción con más consecuencias del sistema: cambia el
estado del pedido, libera dinero y afecta la reputación del viajero. La UI debería
reflejar ese peso (confirmación explícita, resumen de lo que va a pasar).

## Errores manejados

`adminMutation(fn, mensajeÉxito, invalidar, mensajesPorCódigo)`:

| Caso | Tratamiento |
|------|-------------|
| Código presente en `mensajesPorCódigo` | Toast con ese mensaje e invalidación |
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
| R-06 / R-45 | P1 | El backend pagina todas las colas de administración con `meta.nextCursor` desde el 2026-12-10 (KYC en orden FIFO por envío). **La UI solo pide la primera página**: deuda de UI |
| R-15 | — | Resuelto en el backend: el filtro `status` se valida. La UI solo envía valores de `OrderStatus` |

**Además, no cubierto por un id:**

- Sin "cargar más" en las colas, la operación se queda ciega en cuanto haya
  volumen. Las búsquedas `POST …/search` por documento devuelven un array.
- Sin colas ordenadas por **urgencia** ni señal de holgura crítica frente a la
  fecha de viaje: el operador no sabe qué atender primero.
- La resolución de disputas no tiene evidencia ni resultado estructurado
  (limitación del backend, → R-23).
- Curaduría: sin edición, sin reactivación, sin ver inactivos.
- `/admin/viajeros/[travelerProfileId]` no tiene entrada en la barra lateral; se
  llega desde la ficha de usuario y desde el expediente KYC. Hasta el 2026-12-10
  el layout la gateaba como `ADMIN` por omisión y un usuario `RIESGO_LEGAL` (el
  rol que exige el backend) veía "acceso restringido"; corregido con
  `HIDDEN_SECTIONS`.
- Sin componente `pagination` en el design system; las colas usan `Table`
  (`components/ui/table.tsx`) desde el 2026-12-10.
- Sin exportación a CSV de ninguna cola.
- Sin pruebas de componentes.

## Pendientes

- [x] *2026-12-10* Cola KYC con visor de artefactos y decisión con motivo (ya existía; se añadieron los códigos de R-18)
- [x] *2026-12-10* Blocklist de documentos con búsqueda por cuerpo (R-19)
- [x] *2026-12-10* Búsqueda de usuarios por documento por cuerpo (R-19)
- [x] Perfil de riesgo del viajero y ajuste de límite (R-05 aplicado en el backend)
- [x] Motivo obligatorio al suspender
- [ ] Paginación en todas las colas con `apiGetWithMeta` + `useInfiniteQuery` (→ R-06; la API ya la soporta)
- [ ] Ordenación por urgencia y señal de holgura crítica *(requiere API)*
- [ ] Curaduría: edición, reactivación, listado de inactivos *(requiere API)*
- [ ] Dividir `api.ts` por área
- [x] *2026-12-10* Colas con `Table` y navegación móvil con `Sheet`
- [ ] Componente `pagination` en el design system
- [ ] Confirmación explícita en `confirm-hub-reception` desde la cola (en el expediente ya hay diálogo con resumen de efectos desde el 2026-12-10)
- [ ] Exportación a CSV de las colas
- [ ] Dashboard de KPI y consulta de auditoría *(requieren API)*
