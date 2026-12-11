# Feature: `orders`

Crear y seguir encargos. Es el espacio del comprador. Espejo del módulo `orders`
del backend.

Ficheros: `src/features/orders/**`, `src/app/(app)/comprar/**`.

---

## Piezas

| Fichero | Qué es |
|---------|--------|
| `api.ts` | `create`, `quote` (parseada con `pricingQuoteSchema`), `list`, `get`, `confirmDelivery`, `cancel`, `rate`, `reportIssue` |
| `hooks.ts` | `useMyOrders`, `useOrder` (polling solo mientras el pedido está activo), `useSizeQuotes` (cotización por tamaño con debounce), `ACTIVE_ORDER_STATUSES` y los hooks de acción |
| `schemas.ts` | Esquemas de respuesta y del formulario de creación (`sizeCategory` obligatorio, precio con 2 decimales como máximo). `SIZE_UI`: etiqueta, referencia de equipaje y ejemplos por tamaño (también lo usa la curaduría de `/admin`) |
| `next-step.ts` | `buyerNextStep({ status, flow, fulfillmentStatus, paymentStatus, neededBy })` → `{ title, description, action? }`: el bloque «Siguiente paso» del detalle. Función pura con `next-step.test.ts` |
| `order-prefill.ts` | Parámetros de `/comprar/nuevo` (`parseOrderPrefill`), enlace de «Repetir pedido» (`repeatOrderHref`), `isQuotablePrice`. Con `order-prefill.test.ts` |
| `product-resolver.ts` | Heurística local de resolución de producto por URL |
| `components/create-order-form.tsx` | Asistente de 3 pasos (Producto, Entrega, Resumen) con `FormSteps`, `FormSection` y `FormActions`. El tamaño del paquete va en «Producto»; el resumen muestra tamaño, «Precio del producto», «Servicio de entrega» y «Total estimado» |
| `components/size-selector.tsx` | Tres tarjetas de tamaño como grupo de radios nativos (`role="radiogroup"`): icono de `size-icon.tsx`, etiqueta, referencia de equipaje, ejemplos y total estimado de esa opción |
| `components/next-step-card.tsx` | Bloque «Siguiente paso»: título, una o dos frases y la acción (`Pagar pedido`, `Confirmar entrega`, `Calificar pedido` o `Repetir pedido`). La acción no se repite en el resumen |
| `components/order-list.tsx` | `ListCard` con una fila por pedido (icono por tamaño, fecha, total, estado), filtro por estado (incluye `EXPIRED`), paginación infinita y estados vacío/error |
| `components/order-detail.tsx` | Detalle a dos columnas en escritorio: «Siguiente paso», resumen (total, precio del producto, servicio de entrega, estado del pago y acciones secundarias), estado (stepper vertical) y viajero a un lado; datos (`DetailList`) e historial al otro. En móvil, «Siguiente paso» y resumen primero |
| `components/cancel-order-dialog.tsx` | Confirmación de «Cancelar pedido» (sustituye a `window.confirm`; la mutación sigue en `useCancelOrder`) |
| `components/form-steps.tsx`, `size-icon.tsx`, `order-format.ts` | Indicador de pasos, icono por tamaño y formato de importes y fechas (con prueba). `neededBy` es fecha de día: se muestra con `formatDay` de `lib/dates` |

## Endpoints que consume

| Método | Ruta | Nota |
|--------|------|------|
| GET | `/pricing/quote?price=&size=` | **Público**; solo devuelve el total. En el formulario, una consulta por tamaño tras 400 ms sin cambios en el precio |
| POST | `/orders` | |
| GET | `/orders` | **Cursor real** (`limit + 1` en el backend) |
| GET | `/orders/:id` | Detalle + timeline + viajero público. Ya no incluye `receivingAddress` (R-30) |
| POST | `/orders/:id/confirm-delivery` | |
| POST | `/orders/:id/cancel` | |
| POST | `/orders/:orderId/ratings` | Cierra el pedido |
| POST | `/orders/:orderId/report-issue` | |

Además consume `catalog` (productos recomendados) y `geography` (países, ciudades,
corredores) desde el formulario de creación, y `payments` (`GET /orders/:id/payment`)
desde el detalle, en **todos** los estados: un viaje cancelado devuelve el pedido a
`PENDING_ASSIGNMENT` sin tocar el pago, y un cancelado puede tener reembolso.

## Estado y hooks

| Hook | Tipo | Nota |
|------|------|------|
| `useMyOrders(status?)` | `useInfiniteQuery` | Páginas de 10, `getNextPageParam` desde `meta.nextCursor` |
| `useOrder(orderId, { poll })` | `useQuery` | `refetchInterval: 30s` mientras el estado esté en `ACTIVE_ORDER_STATUSES` (incluye `DELIVERED` y `DISPUTED`, que cambian sin el comprador); un pedido cerrado deja de consultarse |
| `useSizeQuotes(price)` | `useQueries` | Total estimado de `SMALL`, `MEDIUM` y `LARGE` con el precio estable 400 ms; el resumen reutiliza la consulta del tamaño elegido |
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
3. Elige el tamaño del paquete (obligatorio) viendo el total estimado de cada opción
4. Elige país y ciudad de entrega
5. Resumen: precio del producto, servicio de entrega y total estimado del tamaño elegido
6. POST /orders con el sizeCategory elegido
```

### Tamaño del paquete (fase 2, 2026-12-10)

Antes se cotizaba y creaba todo pedido como `MEDIUM`, e ignoraba el `size` de la
vitrina: se cobraba mal y el viajero juzgaba «si cabe» con un dato falso. Ahora:

- `sizeCategory` es obligatorio en `createOrderFormSchema` («Selecciona el tamaño
  del paquete»). Al pulsar «Continuar» sin tamaño, el error aparece y el foco va
  al grupo.
- Si llega `size` válido en la URL se preselecciona; si no, no hay preselección.
- Referencias: Pequeño (bolso de mano: audífonos, perfume, reloj, cosméticos),
  Mediano (maleta de mano: teléfono, tablet, laptop, zapatos), Grande (maleta
  facturada: consola de videojuegos, freidora de aire, cafetera).
- Verificado en el navegador: un pedido creado con `size=LARGE` llega a la API
  como `LARGE` y su `estimatedTotalAmount` coincide con el total del resumen.

### Parámetros de `/comprar/nuevo`

| Parámetro | Uso |
|-----------|-----|
| `product` | Id de un producto recomendado (`recommendedProductHref`). Con él se ignora el resto |
| `name`, `url`, `price` | Nombre, enlace y precio (> 0) |
| `size` | `SMALL` · `MEDIUM` · `LARGE` (nuevo) |
| `repeat=1` | Viene de «Repetir pedido»: aviso «Datos copiados del pedido anterior» |

### Pedido desde un producto recomendado (2026-12-11)

Antes, la vitrina pasaba nombre, enlace, precio y tamaño por la URL y el
formulario los dejaba editables: el comprador podía cambiar el enlace o el
nombre y crear un pedido que ya no correspondía al producto recomendado.

Ahora la vitrina envía solo `?product=<id>` y `CreateOrderForm`:

- Carga el producto con `useRecommendedProduct(id)` (misma consulta que la
  vitrina). Sin el producto en la lista (desactivado o id desconocido) muestra
  «Producto no disponible» con «Crear pedido con enlace»; si la consulta falla,
  `ErrorState` con reintento.
- En el paso «Producto» muestra el producto en solo lectura (nombre, enlace,
  precio, tamaño, país de compra y total estimado) con «Usar otro producto», que
  abre el formulario vacío.
- Fija el país de compra al `originCountryId` del producto y limita los países
  de entrega a los que tienen ruta desde él.
- No ejecuta `product-resolver.ts`: la heurística sobrescribía nombre y precio.
- Envía a `POST /orders` los datos del catálogo, no los del estado del
  formulario, incluida la moneda del producto.

La API sigue aceptando cualquier dato en `POST /orders`: un comprador puede crear
un pedido libre con el enlace que quiera, así que el bloqueo es de la UI. El
pedido no guarda de qué producto recomendado salió.

## Detalle del pedido (fase 2, 2026-12-10)

### «Siguiente paso»

`buyerNextStep` dice en una o dos frases qué ocurre y si el comprador tiene que
actuar. Cada texto se contrastó con el backend:

| Estado | Texto (resumen) | Acción |
|--------|-----------------|--------|
| `PENDING_ASSIGNMENT` | Visible para los viajeros de la ruta; el pago se solicita al reclamarlo. Con `neededBy`: «Si ningún viajero lo reclama antes del {fecha}, el pedido expira» (la API expira cuando `neededBy < now`, medianoche UTC). Si ya hay pago (viaje cancelado), lo dice | — |
| `ASSIGNED` / `SOURCING` sin pago | Pagar para que se realice la compra (o «el último intento fue rechazado») | Pagar pedido |
| `ASSIGNED` pagado | Compra el viajero (A) o la Plataforma (B/C) | — |
| `SOURCING` | Recepción del producto (A), envío al viajero (B/C), inicio del viaje | — |
| `IN_TRANSIT` | Entrega en el punto de consolidación (C) o entrega directa (A/B) | — |
| `READY_FOR_DELIVERY` | Confirmar al recibir; en A/B, «si no, reporta un problema» | Confirmar entrega |
| `DELIVERED` | Calificar; sin calificación se completa al vencer el plazo | Calificar pedido |
| `COMPLETED`, `CANCELLED`, `EXPIRED` | Sin acciones pendientes; estado del cobro | Repetir pedido |
| `DISPUTED` | La Plataforma resuelve si continúa o se cancela | — |

Un pago pendiente en un estado pagable tiene prioridad: la acción es pagar.

### Resumen

«Total estimado» con «Precio del producto» y «Servicio de entrega» (total −
precio, que el comprador puede calcular; nunca el reparto viajero/plataforma),
el estado del pago (`PaymentCard`) y las acciones que no están en «Siguiente
paso» (confirmar entrega si el paso es pagar, reportar un problema, cancelar).
«Precio del producto» salió de «Datos del pedido» para no repetirse.

### «Repetir pedido»

En `COMPLETED`, `CANCELLED` y `EXPIRED`, botón secundario en «Siguiente paso»
que abre `/comprar/nuevo` con nombre, enlace, precio, tamaño y `repeat=1`.

`product-resolver.ts` es una heurística **de cliente**: reconoce ocho dominios
(Amazon en cuatro países, Walmart, Best Buy, eBay, Apple), infiere el nombre
limpiando el path de la URL, y devuelve `confidence: "high" | "low"`. Un dominio
no reconocido devuelve `unsupported_domain`.

Es un truco elegante para que el formulario no esté vacío, pero está en el sitio
equivocado: en el backend podría enriquecerse de verdad (scraping, catálogos,
verificación de precio). Registrado como pendiente de decisión.

## Regla de visibilidad del dinero

El comprador ve `estimatedTotalAmount` y, por decisión del 2026-12-10, la línea
«Servicio de entrega» = total − precio (dos cifras que él mismo conoce: escribe el
precio). Nunca ve el reparto entre viajero y plataforma. El DTO del backend no
expone `platformFeeAmount` ni `travelerRewardAmount`, así que la regla se respeta
por construcción: **no hay nada que ocultar en el cliente**.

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
- El detalle hace polling cada 30 s mientras el pedido está activo, sin pausar en
  segundo plano (→ FE-E9). Desde la fase 2 deja de consultar un pedido cerrado.
- `VALIDATION_ERROR` del alta se mapea con una tabla de campos y lleva al paso del
  campo; un campo desconocido produce un toast.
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
- [ ] Pruebas del formulario de creación con cotización en vivo (las reglas puras ya tienen prueba: `order-prefill.test.ts`, `next-step.test.ts`)
- [x] *2026-12-10* Selector de tamaño obligatorio y cotización por tamaño (fase 2)
- [x] *2026-12-10* «Siguiente paso», «Repetir pedido» y desglose «Servicio de entrega» en el detalle (fase 2)
