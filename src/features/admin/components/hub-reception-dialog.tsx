"use client";

import { Info, Star } from "lucide-react";
import { useState } from "react";
import { ConfirmDialog } from "@/components/feedback/confirm-dialog";
import { statusLabel } from "@/components/status/order-status";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { useConfirmHubReception } from "@/features/admin/api";
import { cn } from "@/lib/utils";
import { formatMoney } from "./admin-format";

/**
 * Confirmar recepción en hub (Flujo C): cambia el pedido a «Listo para entrega»,
 * libera el pago al viajero y, opcionalmente, puntúa al viajero. Siempre pasa
 * por confirmación con el resumen de efectos, desde la cola y desde el expediente.
 */
export function HubReceptionDialog({
  order,
  size = "default",
  triggerLabel = "Confirmar recepción en hub",
}: {
  order: {
    id: string;
    productName: string;
    travelerName: string | null;
    travelerEmail: string | null;
    travelerRewardAmount: number;
  };
  size?: "default" | "sm";
  /** En la cola se acorta a «Confirmar recepción» para que quepa la columna de acciones. */
  triggerLabel?: string;
}) {
  const [score, setScore] = useState(0);
  const confirm = useConfirmHubReception();
  const traveler = order.travelerName ?? order.travelerEmail ?? "Sin viajero asignado";

  return (
    <ConfirmDialog
      trigger={<Button size={size}>{triggerLabel}</Button>}
      onOpenChange={(open) => {
        if (!open) setScore(0);
      }}
      title="Confirmar recepción en hub"
      description={order.productName}
      details={[
        { label: "Viajero", value: traveler },
        {
          label: "Pago al viajero",
          value: <span className="number-display text-sm font-semibold">{formatMoney(order.travelerRewardAmount)}</span>,
        },
      ]}
      confirmLabel="Confirmar recepción en hub"
      pendingLabel="Confirmando…"
      pending={confirm.isPending}
      onConfirm={(close) =>
        confirm.mutate({ orderId: order.id, travelerScore: score || undefined }, { onSuccess: close })
      }
    >
      <Alert variant="info">
        <Info />
        <AlertDescription>
          El pedido pasa a «{statusLabel("READY_FOR_DELIVERY")}» y se libera el pago al viajero.
        </AlertDescription>
      </Alert>
      <fieldset className="space-y-2">
        <legend className="text-sm font-medium text-ink">Calificación del viajero (opcional)</legend>
        <div className="flex gap-1">
          {[1, 2, 3, 4, 5].map((v) => (
            <button
              key={v}
              type="button"
              aria-label={`${v} de 5`}
              aria-pressed={score >= v}
              onClick={() => setScore(v === score ? 0 : v)}
              className="inline-flex size-11 items-center justify-center rounded-full outline-none transition-colors hover:bg-surface-soft focus-visible:ring-4 focus-visible:ring-primary/20"
            >
              <Star
                aria-hidden
                className={cn("size-7", score >= v ? "fill-accent-yellow text-accent-yellow" : "text-hairline")}
              />
            </button>
          ))}
        </div>
      </fieldset>
    </ConfirmDialog>
  );
}
