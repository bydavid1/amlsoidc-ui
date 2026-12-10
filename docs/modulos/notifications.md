# Feature: `notifications`

Bandeja de notificaciones y la **narrativa** del producto. Espejo del módulo
`notifications` del backend.

Ficheros: `src/features/notifications/api.ts`,
`src/features/notifications/describe.ts` (+ `describe.test.ts`),
`src/app/(app)/notificaciones/`, y la campana de
`src/components/layout/app-shell.tsx`.

---

## Endpoints que consume

| Método | Ruta | Nota |
|--------|------|------|
| GET | `/notifications?limit=50&cursor=` | Cursor real (`meta.nextCursor`). La UI pagina con `useInfiniteQuery` y «Cargar más» desde el 2026-12-10 (fase 2). `unreadOnly=true` solo se envía si se pide |
| POST | `/notifications/:id/read` | El backend filtra por `userId`: imposible marcar la de otro |

## Hooks

| Hook | Qué hace |
|------|----------|
| `useNotifications()` | `useInfiniteQuery` (páginas de 50, clave `["notifications", "mine", "pages"]`), `data` = lista aplanada sin repetidos, `refetchInterval: 30s` (refresca todas las páginas cargadas) |
| `useUnreadCount()` | Deriva el conteo de la misma consulta (páginas cargadas): **no hace una petición extra**. Misma firma (`number`) que usa la campana de `app-shell.tsx` |
| `useMarkNotificationRead()` | Invalida en `onSettled` (tanto en éxito como en error) |

`useUnreadCount` deriva del caché de `useNotifications` en lugar de consultar un
endpoint de conteo. Es la decisión correcta: una consulta menos y el número
siempre coherente con la lista. La página se mantiene en 50 para que la campana
cuente lo mismo que antes de paginar; si el usuario carga más páginas, el conteo
las incluye.

## `describeNotification`

Traduce `(type, payload)` a `{ text, href }`. Vive en `describe.ts`, sin
dependencias de React, y `api.ts` la reexporta. Texto funcional, sin tono
conversacional (actualizado 2026-12-10):

| Evento | Texto | Destino |
|--------|-------|---------|
| `TRAVELER_ASSIGNED` | "Viajero asignado al pedido: {nombre}." / sin nombre: "Viajero asignado al pedido." | Detalle del pedido |
| `ORDER_STATUS_CHANGED` → `SOURCING` | "Compra del producto en gestión." | Detalle del pedido |
| → `fulfillment:RECEIVED_BY_TRAVELER` | "Paquete recibido por el viajero." | Detalle del pedido |
| → `IN_TRANSIT` | "Pedido en tránsito hacia el país de destino." | Detalle del pedido |
| → `READY_FOR_DELIVERY` | "Pedido listo para entrega." | Detalle del pedido |
| → `EXPIRED` | "Pedido expirado: la fecha límite pasó sin viajero asignado." (R-35, expiración horaria) | Detalle del pedido |
| → otro estado | "Estado del pedido actualizado: {etiqueta}." | Detalle del pedido |
| `ASSIGNMENT_CANCELLED` (al viajero; payload `{ orderId, assignmentId, productName }`) | "Asignación cancelada: {producto}." | `/viajar/encargos` |
| Tipo desconocido | "Notificación nueva." | `/notificaciones` |

Antes, `IN_TRANSIT` decía "va en camino a El Salvador" con el país cableado; se
retiró. Cubierta por `describe.test.ts` (8 casos).

`notificationOrderState(n)` (también en `describe.ts`) extrae el estado destino
sin el prefijo `fulfillment:`; lo usan `describeNotification` y la bandeja.

La bandeja (`/notificaciones`) cubre los cuatro estados: `ListSkeleton`,
`EmptyState` con `BellIllustration` («Sin notificaciones», enlace a pedidos o
viajes según el rol), `ErrorState` con **Reintentar**, y lista en `ListCard`
(2026-12-10): icono lucide por tipo y por estado destino, no leídas con punto
azul y texto en negrita, fecha relativa la última semana y corta después, y
botón «Cargar más» mientras haya páginas (sustituye al aviso «Últimas 50
notificaciones»). La cabecera indica «N sin leer», o «N+ sin leer» si quedan
páginas. Pulsar una fila sigue marcándola como leída y navegando a su destino.

## Deuda y riesgos

| Id | Sev | Qué |
|----|-----|-----|
| R-06 | — | Resuelto en la UI el 2026-12-10: «Cargar más» con `useInfiniteQuery`. La campana cuenta las no leídas de lo cargado (primeras 50) |

**Además, no cubierto por un id:**

- **El viajero solo recibe `ASSIGNMENT_CANCELLED`.** No se le notifica cuando el
  comprador paga, cuando se abre una disputa ni cuando Operaciones registra la
  compra. Es una limitación del backend.
- **Nadie entrega las notificaciones.** Se persisten y se leen en la app: no hay
  correo ni push. Si el usuario no abre la aplicación, no se entera de nada.
- No hay "marcar todas como leídas": falta un endpoint (`POST /notifications/read-all`);
  hacerlo en el cliente serían N peticiones.
- No hay agrupación ni deduplicación: cinco transiciones seguidas son cinco
  entradas.
- El `payload` es `Record<string, unknown>` y se comprueba con `typeof` campo a
  campo. Es defensivo y correcto dado que el backend no versiona el esquema, pero
  significa que un cambio de forma **no falla ruidoso**.
- Sin `aria-live` en la campana ni en los toasts (→ FE-E5): un lector de pantalla
  no anuncia una notificación nueva.
- Polling cada 30 s sin pausa en segundo plano (→ FE-E9).
- `describeNotification` tiene pruebas unitarias; la bandeja y la campana no.

## Pendientes

- [x] *2026-12-10* Paginación con `useInfiniteQuery` (→ R-06); `useUnreadCount`
      suma las páginas cargadas
- [ ] Conteo exacto de no leídas en la campana *(requiere un endpoint de conteo,
      p. ej. `GET /notifications/unread-count`)*
- [x] *2026-12-10* Retirar el país de destino cableado de `IN_TRANSIT`
- [ ] "Marcar todas como leídas"
- [ ] Agrupar notificaciones del mismo pedido
- [ ] `aria-live` en la campana y los toasts
- [ ] Pausar el polling en segundo plano
- [x] *2026-12-10* Pruebas de `describeNotification` (`describe.test.ts`)
- [x] *2026-12-10* Tipo `ASSIGNMENT_CANCELLED` (primer tipo dirigido al viajero)
- [x] *2026-12-10* Estado de error con reintento en `/notificaciones`
- [ ] Añadir los tipos dirigidos al viajero que el backend vaya incorporando
