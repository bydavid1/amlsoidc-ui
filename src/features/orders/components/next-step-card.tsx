"use client";

import { CircleCheck, RotateCcw, Signpost, Star } from "lucide-react";
import Link from "next/link";
import { IconTile } from "@/components/feedback/icon-tile";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { PayOrderButton } from "@/features/payments/components/payment-card";
import { RatingDialog } from "@/features/ratings/rating-dialog";
import type { BuyerNextStep } from "../next-step";

/**
 * «Siguiente paso» del detalle del pedido: qué ocurre ahora y, si aplica, la
 * acción del comprador. La acción vive solo aquí; el resumen no la repite.
 * Los textos salen de `buyerNextStep` (función pura con pruebas).
 */
export function NextStepCard({
  orderId,
  step,
  repeatHref,
  confirmPending,
  disabled,
  onConfirmDelivery,
}: {
  orderId: string;
  step: BuyerNextStep;
  repeatHref: string;
  confirmPending: boolean;
  disabled: boolean;
  onConfirmDelivery: () => void;
}) {
  return (
    <section
      aria-labelledby="next-step-title"
      className="space-y-4 rounded-[24px] border border-hairline bg-card p-5 sm:p-6"
    >
      <div className="flex items-center gap-3">
        <IconTile icon={Signpost} size="sm" />
        <h2 id="next-step-title" className="title-md text-ink">
          Siguiente paso
        </h2>
      </div>
      <div className="space-y-1">
        <p className="title-sm text-ink">{step.title}</p>
        <p className="body-sm text-body-text">{step.description}</p>
      </div>

      {step.action === "pay" && <PayOrderButton orderId={orderId} className="w-full" />}

      {step.action === "confirm-delivery" && (
        <Button size="lg" className="w-full" disabled={disabled} onClick={onConfirmDelivery}>
          <CircleCheck aria-hidden />
          {confirmPending ? "Confirmando…" : "Confirmar entrega"}
        </Button>
      )}

      {step.action === "rate" && (
        <RatingDialog
          orderId={orderId}
          title="Calificar pedido"
          trigger={
            <Button size="lg" className="w-full">
              <Star aria-hidden /> Calificar pedido
            </Button>
          }
        />
      )}

      {step.action === "repeat-order" && (
        <Button asChild variant="secondary" size="lg" className="w-full">
          <Link href={repeatHref}>
            <RotateCcw aria-hidden /> Repetir pedido
          </Link>
        </Button>
      )}
    </section>
  );
}

export function NextStepSkeleton() {
  return (
    <div
      aria-busy
      aria-label="Cargando siguiente paso"
      className="space-y-4 rounded-[24px] border border-hairline bg-card p-5 sm:p-6"
    >
      <Skeleton className="h-9 w-40" />
      <Skeleton className="h-5 w-2/3" />
      <Skeleton className="h-10 w-full" />
    </div>
  );
}
