# Feature: `payments`

Checkout y estado del pago del servicio. Espejo del módulo `payments` del backend.

Ficheros: `src/features/payments/**`,
`src/app/(app)/comprar/[orderId]/pago-sandbox/page.tsx`.

> R-01 quedó resuelto en la UI el 2026-12-10: la confirmación sandbox es un
> endpoint autenticado del comprador y ya no hay ningún secreto en el bundle.

---

## Piezas

| Fichero | Qué es |
|---------|--------|
| `api.ts` | `paymentsApi.get` / `.checkout` / `.confirmSandbox`, `usePayment`, `useStartCheckout`, `useConfirmSandboxPayment`, `paymentSchema` |
| `components/payment-card.tsx` | `PaymentCard({ payment })`: estado del cobro dentro del resumen del detalle, en cualquier estado del pedido. «Pedido pagado» (importe y fecha de pago), «Reembolso en proceso» (`REFUND_DUE`) o «Reembolsado» (`REFUNDED`). Sin cobro (`null`, `PENDING`, `FAILED`) no muestra nada. `PayOrderButton({ orderId })`: «Pagar pedido», lo usa «Siguiente paso» del detalle |
| `app/(app)/comprar/[orderId]/pago-sandbox/page.tsx` | Checkout simulado: importe destacado, «Aprobar pago» como acción principal y «Rechazar pago» secundaria, sobre `useConfirmSandboxPayment` |

Esta feature declara sus hooks dentro de `api.ts` en lugar de un `hooks.ts`
aparte. Es el patrón de las features pequeñas del proyecto; consistente con
`notifications`, `geography` y `admin`.

## Endpoints que consume

| Método | Ruta | Nota |
|--------|------|------|
| GET | `/orders/:orderId/payment` | Devuelve `null` si el pago aún no se inició |
| POST | `/orders/:orderId/payment/checkout` | Devuelve `checkoutUrl` |
| POST | `/orders/:orderId/payment/sandbox-confirm` | Cuerpo `{ approved }`; autenticado como comprador dueño del pedido. Devuelve el pago actualizado |

## Flujo

```
1. El detalle del encargo lee el pago (usePayment) y «Siguiente paso» muestra
   «Pagar pedido» si el pedido es pagable y no está cobrado
2. "Pagar pedido" → POST /payment/checkout
3. window.location.assign(checkoutUrl)
4. [SANDBOX] la página de checkout llama a POST /payment/sandbox-confirm
   con { approved: true | false } por lib/api/client
5. Se invalidan ["payments", orderId] y ["orders", "detail", orderId] y se
   vuelve al detalle
```

`useStartCheckout` maneja `ALREADY_PAID` con un `toast.info` e invalida: correcto,
porque es un estado, no un error. Desde la fase 2 también maneja
`409 ORDER_NOT_PAYABLE` (el pedido cambió de estado): avisa e invalida pago y
detalle.

`usePayment(orderId, { enabled, poll })`: el detalle lo consulta en todos los
estados; refresca cada 30 s mientras el pedido está activo y, con `REFUND_DUE`,
hasta que Operaciones registre el reembolso.

`useConfirmSandboxPayment` mapea `PAYMENT_NOT_STARTED` (el checkout no se inició),
`NOT_FOUND` y cualquier `409` (avisa e invalida).

El backend **reutiliza** el pago existente si no está pagado, así que reintentar
el checkout es idempotente. Es la salida para un checkout abandonado, porque no
hay reconciliación automática.

## Estados del pago

`paymentSchema` valida `PENDING` | `PAID` | `FAILED` | `REFUND_DUE` | `REFUNDED`,
con `amount`, `currency` y `paidAt`.

El comprador ve **solo el importe del servicio**, sin desglose entre pago al
viajero y comisión. La regla de visibilidad se respeta por construcción: el DTO
del backend no expone el split.

---

## R-01 — resuelto en la UI (2026-12-10)

Antes, la página sandbox llamaba con `fetch` directo al webhook público
`POST /payments/webhook/sandbox` enviando `NEXT_PUBLIC_SANDBOX_SECRET` como firma:
el secreto quedaba compilado en el bundle y cualquiera podía marcar un pago como
`PAID`.

Cambios aplicados:

- [x] `NEXT_PUBLIC_SANDBOX_SECRET` eliminada de `.env.local.example` y del código.
- [x] La página ya no llama al webhook: usa `POST /orders/:orderId/payment/sandbox-confirm`,
      autenticado, a través de `lib/api/client` (envelope, refresh y errores por
      código).
- [x] Ya no queda ninguna llamada fuera de `lib/api/client` en las features.

El cierre del endpoint público de webhook y del valor por defecto del secreto es
responsabilidad del backend; ver R-01 en
[`docs/plataforma/02-riesgos.md`](https://github.com/bydavid1/amlsoidc/blob/main/docs/plataforma/02-riesgos.md).

---

## Otra deuda

- **No hay indicador de entorno.** Nada impide que la página de sandbox se sirva
  en producción: no hay `NEXT_PUBLIC_ENV` ni comprobación equivalente.
- **Sin reconciliación:** un checkout abandonado deja el pago en `PENDING` para
  siempre. La UI no distingue "aún no pagaste" de "empezaste y no terminaste".
- El polling de `usePayment` corre cada 30 s en el detalle de un pedido activo,
  sumándose al del propio pedido: dos consultas cada 30 s por pantalla abierta.
  Un pedido cerrado deja de consultarse (salvo `REFUND_DUE`).
- `FAILED`: «Siguiente paso» dice «El último intento de pago fue rechazado.» junto
  a «Pagar pedido».
- `REFUND_DUE` → «Reembolso en proceso · La Plataforma ejecuta el reembolso y
  actualiza este estado»; `REFUNDED` → «Reembolsado · Reembolso ejecutado por la
  Plataforma». Sin plazos: el reembolso es manual (ADR-21). La API no expone la
  fecha del reembolso.
- Un pedido que vuelve a pendiente tras pagarse (viaje cancelado) y luego expira
  pasa a `REFUND_DUE` desde el 2026-12-10 (R-53, corregido en el backend): la UI
  muestra «Reembolso del pago en proceso». Un pedido que venció antes de la
  corrección conserva `PAID`; para ese caso «Siguiente paso» indica «Contacta a
  soporte para gestionar el reembolso del pago».
- Sin pruebas de componente; los textos de pago de «Siguiente paso» están en
  `features/orders/next-step.test.ts`.

## Pendientes

- [x] *2026-12-10* Cerrar R-01 desde este lado
- [ ] Indicador de entorno que impida servir la superficie de sandbox en producción
- [x] *2026-12-10* Mensaje para `FAILED`
- [x] *2026-12-10* Mensajes para `REFUND_DUE` y `REFUNDED` (fase 2)
- [ ] Distinguir "no iniciado" de "iniciado y abandonado"
- [ ] Unificar el polling del pago con el del pedido
- [ ] Integrar la pasarela real cuando exista *(requiere API)*
