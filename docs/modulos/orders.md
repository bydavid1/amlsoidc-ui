# Feature: `orders`

Crear y seguir encargos. Es el espacio del comprador. Espejo del módulo `orders`
del backend.

Ficheros: `src/features/orders/**`, `src/app/(app)/comprar/**`.

---

## Piezas

| Fichero | Qué es |
|---------|--------|
| `api.ts` | `create`, `quote`, `list`, `get`, `confirmDelivery`, `cancel`, `rate`, `reportIssue` |
| `hooks.ts` | `useMyOrders`, `useOrder`, y los hooks de acción |
| `schemas.ts` | Esquemas de respuesta y del formulario de creación |
| `product-resolver.ts` | Heurística local de resolución de producto por URL |
| `components/create-order-form.tsx` | Asistente de 3 pasos (Producto, Entrega, Resumen) con `FormSteps`, `FormSection` y `FormActions` |
| `components/order-list.tsx` | `ListCard` con una fila por pedido (icono por tamaño, fecha, total, estado), filtro por estado (incluye `EXPIRED`), paginación infinita y estados vacío/error |
| `components/order-detail.tsx` | Detalle a dos columnas en escritorio: total, pago, acciones, estado (stepper vertical) y viajero a un lado; datos (`DetailList`) e historial al otro. En móvil, total y acciones primero |
| `components/cancel-order-dialog.tsx` | Confirmación de «Cancelar pedido» (sustituye a `window.confirm`; la mutación sigue en `useCancelOrder`) |
| `components/form-steps.tsx`, `size-icon.tsx`, `order-format.ts` | Indicador de pasos, icono por tamaño y formato de importes y fechas (con prueba). `neededBy` es fecha de día: se muestra con `formatDay` de `lib/dates` |

## Endpoints que consume

| Método | Ruta | Nota |
|--------|------|------|
| GET | `/pricing/quote?price=&size=` | **Público**; solo devuelve el total |
| POST | `/orders` | |
| GET | `/orders` | **Cursor real** (`limit + 1` en el backend) |
| GET | `/orders/:id` | Detalle + timeline + viajero público. Ya no incluye `receivingAddress` (R-30) |
| POST | `/orders/:id/confirm-delivery` | |
| POST | `/orders/:id/cancel` | |
| POST | `/orders/:orderId/ratings` | Cierra el pedido |
| POST | `/orders/:orderId/report-issue` | |

Además consume `catalog` (productos recomendados) y `geography` (países, ciudades,
corredores) desde el formulario de creación.

## Estado y hooks

| Hook | Tipo | Nota |
|------|------|------|
| `useMyOrders(status?)` | `useInfiniteQuery` | Páginas de 10, `getNextPageParam` desde `meta.nextCursor` |
| `useOrder(orderId, { poll })` | `useQuery` | `refetchInterval: 30s` cuando el pedido está activo |
| `useConfirmDelivery`, `useCancelOrder`, … | `useMutation` | Vía el helper común `useOrderAction` |

Claves jerárquicas: `["orders", "list", { status }]` y
`["orders", "detail", orderId]`. Cada mutación invalida **detalle y lista**.

### `useOrderAction`: el patrón de manejo de 409

```ts
onError: (error, orderId) => {
  if (code === "BUYER_PROFILE_REQUIRED")      → "Activa el perfil de comprador…"
  if (status === 409)                          → avisa e INVALIDA el detalle
  otro                                         → toast genérico
}
```

Este patrón es la aplicación correcta de la decisión FE-01: **un 409 no es un bug,
es el estado que cambió.** Se avisa y se refresca en lugar de reintentar a ciegas.

## Flujo de creación de encargo

```
1. El comprador pega la URL del producto
2. LocalProductResolver infiere tienda, país e incluso nombre del path
3. Elige tamaño (SMALL/MEDIUM/LARGE) y ciudad de entrega
4. GET /pricing/quote → total aproximado EN VIVO
5. POST /orders
```

`product-resolver.ts` es una heurística **de cliente**: reconoce ocho dominios
(Amazon en cuatro países, Walmart, Best Buy, eBay, Apple), infiere el nombre
limpiando el path de la URL, y devuelve `confidence: "high" | "low"`. Un dominio
no reconocido devuelve `unsupported_domain`.

Es un truco elegante para que el formulario no esté vacío, pero está en el sitio
equivocado: en el backend podría enriquecerse de verdad (scraping, catálogos,
verificación de precio). Registrado como pendiente de decisión.

## Regla de visibilidad del dinero

El comprador ve **solo** `estimatedTotalAmount`. El DTO del backend no expone
`platformFeeAmount` ni `travelerRewardAmount`, así que la regla se respeta por
construcción: **no hay nada que ocultar en el cliente**.

Al añadir una pantalla nueva, no reconstruyas el desglose desde otras fuentes.

## Errores del formulario de creación

| `code` | Tratamiento |
|--------|-------------|
| `PROFILE_INCOMPLETE` | Toast y redirección a `/onboarding?next=/comprar/nuevo` |
| `BUYER_PROFILE_REQUIRED` | Toast |
| `CORRIDOR_NOT_ENABLED` | Error en el país de entrega: "Ruta no habilitada." |
| `CITY_NOT_IN_DESTINATION_COUNTRY` | Error en la ciudad |
| `VALIDATION_ERROR` | Mapeo de `details` a campos |

## Deuda y riesgos

| Id | Sev | Qué |
|----|-----|-----|
| R-30 | ~~P1~~ | Resuelto el 2026-12-10: el detalle ya no muestra la dirección de recepción del viajero; la API dejó de enviarla y `orderDetailSchema` no la declara |
| R-29 | ~~P1~~ | Resuelto el 2026-12-10: se retiró `POST /orders/:id/confirm-purchase` de la API y de la UI (`confirmPurchase`, `useConfirmPurchase`, `buyerActions.canConfirmPurchase` y el botón "Ya compré el producto"). El comprador nunca compra (modelo vigente) |

**Además, no cubierto por un id:**

- Códigos que siguen cayendo en el genérico: `ORDER_NOT_CANCELLABLE` (llega como
  `409` y se trata con el aviso genérico de estado cambiado).
- No se puede **editar** un encargo: ni corregir un precio, ni cambiar la fecha
  límite. El backend tampoco lo permite.
- El formulario crea y cotiza todo pedido como `MEDIUM` (`DEFAULT_SIZE`): no hay
  selector de tamaño y el `size` que envían los productos recomendados se ignora.
  El total del resumen puede diferir del de la vitrina para productos `SMALL`/`LARGE`.
- El detalle hace polling cada 30 s sin pausar en segundo plano (→ FE-E9).
- La resolución de producto vive en el cliente con ocho dominios cableados.
- Sin pruebas del formulario ni del flujo de acciones (solo unitarias de
  `components/status/order-status.ts`).

## Pendientes

- [x] *2026-12-10* Retirar la confirmación de compra del comprador (→ R-29)
- [x] *2026-12-10* Mapear `PROFILE_INCOMPLETE`, `BUYER_PROFILE_REQUIRED`, `CORRIDOR_NOT_ENABLED` y `CITY_NOT_IN_DESTINATION_COUNTRY`
- [x] *2026-12-10* Dejar de mostrar la dirección de recepción al comprador (→ R-30)
- [ ] Decidir si `LocalProductResolver` pasa al backend
- [ ] Pausar el polling en segundo plano
- [ ] e2e: crear encargo y verlo en la lista
- [ ] Pruebas del formulario de creación con cotización en vivo
