"use client";

import { ConfirmDialog } from "@/components/feedback/confirm-dialog";
import { statusLabel } from "@/components/status/order-status";
import { Button } from "@/components/ui/button";
import { useRegisterProcurement } from "@/features/admin/api";
import { formatMoney } from "./admin-format";

/**
 * Registrar compra (Flujos B y C): Operaciones confirma que compró el producto.
 * Muestra producto, precio y comprador antes de registrar.
 *
 * El enlace del producto y el estado del pago no se muestran: `GET /admin/orders`
 * y `/admin/orders/:id` no devuelven `productUrl` ni el estado del cobro
 * (propuestas de backend en docs/modulos/admin.md). Si el servicio no está
 * pagado, la API responde `409 PAYMENT_REQUIRED` (R-52) y `useRegisterProcurement`
 * lo avisa e invalida.
 */
export function ProcurementDialog({
  order,
  size = "default",
}: {
  order: { id: string; productName: string; buyerEmail: string; estimatedPriceAmount: number };
  size?: "default" | "sm";
}) {
  const registerProcurement = useRegisterProcurement();

  return (
    <ConfirmDialog
      trigger={<Button size={size}>Registrar compra</Button>}
      title="Registrar compra"
      description={`El pedido pasa a «${statusLabel("PURCHASED")}». Después se registra el número de guía.`}
      details={[
        { label: "Producto", value: order.productName },
        {
          label: "Precio estimado",
          value: <span className="number-display text-sm font-semibold">{formatMoney(order.estimatedPriceAmount)}</span>,
        },
        { label: "Comprador", value: <span className="break-all">{order.buyerEmail}</span> },
      ]}
      confirmLabel="Registrar compra"
      pendingLabel="Registrando…"
      pending={registerProcurement.isPending}
      onConfirm={(close) => registerProcurement.mutate(order.id, { onSuccess: close })}
    />
  );
}
