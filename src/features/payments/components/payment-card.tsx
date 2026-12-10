"use client";

import { BadgeCheck, CreditCard, RotateCcw, type LucideIcon } from "lucide-react";
import { IconTile, type IconTileTone } from "@/components/feedback/icon-tile";
import { Button } from "@/components/ui/button";
import { formatShortDate, formatMoney } from "@/features/orders/components/order-format";
import { type Payment, useStartCheckout } from "../api";

const PAYMENT_UI: Partial<
  Record<Payment["status"], { title: string; detail: (payment: Payment) => string; icon: LucideIcon; tone: IconTileTone }>
> = {
  PAID: {
    title: "Pedido pagado",
    detail: (payment) => (payment.paidAt ? `Pagado el ${formatShortDate(payment.paidAt)}` : "Pago confirmado"),
    icon: BadgeCheck,
    tone: "success",
  },
  REFUND_DUE: {
    title: "Reembolso en proceso",
    // El reembolso es manual (ADR-21): no hay plazo que prometer.
    detail: () => "La Plataforma ejecuta el reembolso y actualiza este estado",
    icon: RotateCcw,
    tone: "primary",
  },
  REFUNDED: {
    title: "Reembolsado",
    detail: () => "Reembolso ejecutado por la Plataforma",
    icon: RotateCcw,
    tone: "success",
  },
};

/**
 * Estado del cobro dentro del resumen del detalle del pedido. Solo el total que
 * pagó el comprador, nunca el desglose. Sin cobro (`null`, `PENDING`, `FAILED`)
 * no renderiza nada: el pago pendiente lo indica «Siguiente paso», con
 * `PayOrderButton`.
 */
export function PaymentCard({ payment }: { payment: Payment | null | undefined }) {
  const ui = payment ? PAYMENT_UI[payment.status] : undefined;
  if (!payment || !ui) return null;

  return (
    <div className="flex items-start gap-3 border-t border-hairline-soft pt-5">
      <IconTile icon={ui.icon} tone={ui.tone} size="sm" />
      <div className="min-w-0">
        <p className="title-sm text-ink">{ui.title}</p>
        <p className="caption text-body-text">
          <span className="number-display text-[13px] text-ink">
            {formatMoney(payment.amount, payment.currency)} {payment.currency}
          </span>
          {" · "}
          {ui.detail(payment)}
        </p>
      </div>
    </div>
  );
}

/**
 * Inicia el checkout del pedido y redirige al proveedor. El backend reutiliza
 * el pago existente si no está pagado: reintentar es idempotente.
 */
export function PayOrderButton({ orderId, className }: { orderId: string; className?: string }) {
  const checkout = useStartCheckout(orderId);
  return (
    <Button size="lg" className={className} disabled={checkout.isPending} onClick={() => checkout.mutate()}>
      <CreditCard aria-hidden />
      {checkout.isPending ? "Abriendo pago…" : "Pagar pedido"}
    </Button>
  );
}
