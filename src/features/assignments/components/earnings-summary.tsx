import { CircleCheck, Clock, Hourglass } from "lucide-react";
import { StatCard } from "@/components/data/stat-card";
import { formatMoney } from "@/features/orders/components/order-format";
import type { TravelerEarnings } from "../earnings";

function countText(count: number): string {
  return `${count} ${count === 1 ? "encargo" : "encargos"}`;
}

/**
 * Resumen del pago del viajero (`travelerRewardAmount`, nunca la comisión).
 * «Completado» sigue el momento en que el backend da por terminado su trabajo
 * (ver `earnings.ts`). Si la API informa `payoutStatus`, los completados se
 * separan en «Pendiente de pago» y «Pagado»; si no, no se afirma nada del pago.
 */
export function EarningsSummary({
  earnings,
  hasMore,
}: {
  earnings: TravelerEarnings;
  /** Quedan páginas sin cargar: las sumas son parciales. */
  hasMore: boolean;
}) {
  const { inProgress, completed, awaitingPayout, paidOut, payoutKnown, onHoldCount } = earnings;
  const inProgressHint =
    onHoldCount > 0
      ? `${countText(inProgress.count)} · No incluye ${countText(onHoldCount)} con incidencia`
      : countText(inProgress.count);

  return (
    <section aria-labelledby="resumen-pagos" className="space-y-3">
      <h2 id="resumen-pagos" className="sr-only">
        Resumen de pagos
      </h2>
      <div className={payoutKnown ? "grid gap-4 sm:grid-cols-3" : "grid gap-4 sm:grid-cols-2"}>
        <StatCard
          label="Pago por encargos en curso"
          value={formatMoney(inProgress.amount)}
          icon={Clock}
          hint={inProgressHint}
        />
        {payoutKnown ? (
          <>
            <StatCard
              label="Pendiente de pago"
              value={formatMoney(awaitingPayout.amount)}
              icon={Hourglass}
              tone="neutral"
              hint={countText(awaitingPayout.count)}
            />
            <StatCard
              label="Pagado"
              value={formatMoney(paidOut.amount)}
              icon={CircleCheck}
              tone="success"
              hint={countText(paidOut.count)}
            />
          </>
        ) : (
          <StatCard
            label="Pago por encargos completados"
            value={formatMoney(completed.amount)}
            icon={CircleCheck}
            tone="success"
            hint={countText(completed.count)}
          />
        )}
      </div>
      {hasMore && (
        <p className="caption text-muted-foreground">
          Totales calculados sobre los encargos cargados. Carga más encargos para incluir el resto.
        </p>
      )}
    </section>
  );
}
