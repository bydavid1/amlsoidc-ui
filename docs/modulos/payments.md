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
| `components/payment-card.tsx` | Bloque de pago dentro del resumen del detalle del encargo: «Pago pendiente» + «Pagar pedido», o «Pedido pagado». Con `FAILED` indica que el último intento fue rechazado |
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
1. El detalle del encargo muestra la tarjeta de pago (usePayment, polling 30s)
2. "Pagar servicio" → POST /payment/checkout
3. window.location.assign(checkoutUrl)
4. [SANDBOX] la página de checkout llama a POST /payment/sandbox-confirm
   con { approved: true | false } por lib/api/client
5. Se invalidan ["payments", orderId] y ["orders", "detail", orderId] y se
   vuelve al detalle
```

`useStartCheckout` maneja `ALREADY_PAID` con un `toast.info` e invalida: correcto,
porque es un estado, no un error.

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
- El polling de `usePayment` corre cada 30 s en el detalle del encargo, sumándose
  al del propio pedido: dos consultas cada 30 s por pantalla abierta.
- `FAILED` muestra desde el 2026-12-10 «El último intento de pago fue rechazado.
  Vuelve a intentarlo.» junto a «Pagar pedido» (solo texto; la acción no cambia).
- `REFUND_DUE` se muestra como «Pedido pagado» y `REFUNDED` no tiene mensaje: el
  comprador de un pedido cancelado no ve el estado de su reembolso.
- Sin pruebas.

## Pendientes

- [x] *2026-12-10* Cerrar R-01 desde este lado
- [ ] Indicador de entorno que impida servir la superficie de sandbox en producción
- [x] *2026-12-10* Mensaje para `FAILED`
- [ ] Mensajes para `REFUND_DUE` y `REFUNDED`
- [ ] Distinguir "no iniciado" de "iniciado y abandonado"
- [ ] Unificar el polling del pago con el del pedido
- [ ] Integrar la pasarela real cuando exista *(requiere API)*
