"use client";

import { BadgeCheck, CreditCard } from "lucide-react";
import { IconTile } from "@/components/feedback/icon-tile";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { formatMoney } from "@/features/orders/components/order-format";
import { usePayment, useStartCheckout } from "../api";

const PAYABLE = new Set(["ASSIGNED", "SOURCING", "IN_TRANSIT", "READY_FOR_DELIVERY"]);

/**
 * Pago del pedido (docs/design/10-pagos.md): producto + servicio, se paga
 * tras el claim y es requisito para que se registre la compra del producto
 * (la registra el viajero en el Flujo A u Operaciones en B/C; nunca el
 * comprador). El buyer ve el monto total, nunca el desglose.
 *
 * Bloque sin card propia: se integra en el resumen del detalle del pedido,
 * separado por un hairline superior. No renderiza nada si el pago no aplica.
 */
export function PaymentCard({ orderId, orderStatus }: { orderId: string; orderStatus: string }) {
  const relevant = PAYABLE.has(orderStatus);
  const payment = usePayment(orderId, relevant);
  const checkout = useStartCheckout(orderId);

  if (!relevant) return null;

  if (payment.isLoading) {
    return (
      <div aria-busy aria-label="Cargando pago" className="space-y-3 border-t border-hairline-soft pt-5">
        <Skeleton className="h-11 w-3/4" />
        <Skeleton className="h-12 w-full rounded-full" />
      </div>
    );
  }

  const status = payment.data?.status;

  if (status === "PAID" || status === "REFUND_DUE") {
    return (
      <div className="flex items-start gap-3 border-t border-hairline-soft pt-5">
        <IconTile icon={BadgeCheck} tone="success" size="sm" />
        <div className="min-w-0">
          <p className="title-sm text-ink">Pedido pagado</p>
          <p className="caption text-body-text">
            {payment.data && (
              <>
                <span className="number-display text-[13px] text-ink">
                  {formatMoney(payment.data.amount, payment.data.currency)} {payment.data.currency}
                </span>
                {" · "}
              </>
            )}
            Pago retenido por la Plataforma
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-4 border-t border-hairline-soft pt-5">
      <div className="flex items-start gap-3">
        <IconTile icon={CreditCard} size="sm" />
        <div className="min-w-0">
          <p className="title-sm text-ink">Pago pendiente</p>
          <p className="caption text-body-text">
            {status === "FAILED"
              ? "El último intento de pago fue rechazado. Vuelve a intentarlo."
              : "Requerido para la compra del producto."}
          </p>
        </div>
      </div>
      <Button
        size="lg"
        className="w-full"
        disabled={checkout.isPending}
        onClick={() => checkout.mutate()}
      >
        <CreditCard aria-hidden />
        {checkout.isPending ? "Abriendo pago…" : "Pagar pedido"}
      </Button>
    </div>
  );
}
