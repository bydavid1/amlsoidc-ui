"use client";

import { CalendarClock, Tag } from "lucide-react";
import { ListCard, ListRow } from "@/components/data/list-card";
import { EmptyState } from "@/components/feedback/empty-state";
import { ErrorState } from "@/components/feedback/error-state";
import { IconTile } from "@/components/feedback/icon-tile";
import { ListSkeleton } from "@/components/feedback/list-skeleton";
import { SearchIllustration } from "@/components/illustrations/spot";
import { Button } from "@/components/ui/button";
import { SIZE_UI } from "@/features/orders/schemas";
import { formatDay } from "@/features/trips/components/trip-format";
import { ApiError } from "@/lib/api/types";
import { useAvailableOrders, useClaimOrder } from "../hooks";
import { sizeIcon } from "./size-icon";

/**
 * Encargos disponibles para UN viaje (modelo discovery+claim): el viajero ve
 * producto, tamaño y su pago, y decide qué le cabe. El primero que reclama gana;
 * el `409 ORDER_ALREADY_TAKEN` lo maneja `useClaimOrder`.
 */
export function AvailableOrders({ tripId }: { tripId: string }) {
  const query = useAvailableOrders(tripId);
  const claim = useClaimOrder(tripId);

  if (query.isLoading) {
    return <ListSkeleton rows={3} />;
  }

  if (query.isError) {
    const apiError = query.error instanceof ApiError ? query.error : null;
    const isTripNotOpen = apiError?.code === "TRIP_NOT_OPEN";

    return isTripNotOpen ? (
      <ErrorState
        title="Viaje no publicado"
        description="Solo los viajes publicados muestran encargos disponibles."
        onRetry={() => void query.refetch()}
      />
    ) : (
      <ErrorState
        title="No se pudieron cargar los encargos disponibles"
        onRetry={() => void query.refetch()}
      />
    );
  }

  const orders = query.data ?? [];

  if (orders.length === 0) {
    return (
      <EmptyState
        illustration={<SearchIllustration />}
        title="Sin encargos disponibles"
        description="Los encargos nuevos de esta ruta aparecen aquí al publicarse."
      />
    );
  }

  return (
    <ListCard>
      {orders.map((order) => {
        const sizeUi = SIZE_UI[order.sizeCategory];
        const claiming = claim.isPending && claim.variables === order.id;
        return (
          <ListRow
            key={order.id}
            leading={<IconTile icon={sizeIcon(order.sizeCategory)} />}
            title={order.productName}
            meta={
              <span className="flex flex-wrap items-center gap-x-4 gap-y-1">
                <span className="font-medium text-ink">Tamaño {sizeUi.label.toLowerCase()}</span>
                <span className="inline-flex items-center gap-1.5">
                  <Tag aria-hidden className="size-3.5 shrink-0" />
                  Valor del producto ${order.estimatedPriceAmount.toFixed(2)}
                </span>
                {order.neededBy && (
                  <span className="inline-flex items-center gap-1.5">
                    <CalendarClock aria-hidden className="size-3.5 shrink-0" />
                    Fecha límite {formatDay(order.neededBy)}
                  </span>
                )}
              </span>
            }
            trailing={
              <div className="flex w-full items-center justify-between gap-4 sm:w-auto sm:justify-end">
                <p className="text-left sm:text-right">
                  <span className="block caption text-body-text">Tu pago</span>
                  <span className="number-display text-xl text-ink">
                    ${order.travelerRewardAmount.toFixed(2)}
                  </span>
                </p>
                <Button disabled={claim.isPending} onClick={() => claim.mutate(order.id)}>
                  {claiming ? "Reclamando…" : "Reclamar"}
                </Button>
              </div>
            }
          />
        );
      })}
    </ListCard>
  );
}
