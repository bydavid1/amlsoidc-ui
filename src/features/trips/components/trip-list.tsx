"use client";

import { useQueries } from "@tanstack/react-query";
import { CalendarDays, MapPin, MoreHorizontal, Package, Plane, Plus } from "lucide-react";
import Link from "next/link";
import { useMemo, useState } from "react";
import { ListCard, ListRow } from "@/components/data/list-card";
import { EmptyState } from "@/components/feedback/empty-state";
import { ErrorState } from "@/components/feedback/error-state";
import { IconTile } from "@/components/feedback/icon-tile";
import { ListSkeleton } from "@/components/feedback/list-skeleton";
import { SuitcaseIllustration } from "@/components/illustrations/spot";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { assignmentsApi } from "@/features/assignments/api";
import { useMyAssignments } from "@/features/assignments/hooks";
import { geographyApi, useCorridors } from "@/features/geography/api";
import { useCancelTrip, useCloseTrip, useMyTrips, usePublishTrip } from "../hooks";
import { CancelTripDialog, CloseTripDialog } from "./trip-action-dialogs";
import { formatDay } from "./trip-format";
import { TripRoute } from "./trip-route";
import { TripStatusBadge } from "./trip-status-badge";

export function TripList() {
  const query = useMyTrips();
  const publish = usePublishTrip();
  const close = useCloseTrip();
  const cancel = useCancelTrip();
  const assignments = useMyAssignments();
  const corridors = useCorridors();
  const [closeTargetId, setCloseTargetId] = useState<string | null>(null);
  const [cancelTargetId, setCancelTargetId] = useState<string | null>(null);

  const trips = useMemo(() => query.data?.pages.flatMap((p) => p.items) ?? [], [query.data]);
  const busy = publish.isPending || close.isPending || cancel.isPending;

  const countryById = useMemo(() => {
    const map = new Map<string, { name: string; iso2: string }>();
    for (const corridor of corridors.data ?? []) {
      map.set(corridor.origin.id, {
        name: corridor.origin.name,
        iso2: corridor.origin.iso2,
      });
      map.set(corridor.destination.id, {
        name: corridor.destination.name,
        iso2: corridor.destination.iso2,
      });
    }
    return map;
  }, [corridors.data]);

  const destinationCountryIds = useMemo(
    () => Array.from(new Set(trips.map((trip) => trip.destinationCountryId))),
    [trips],
  );

  const cityQueries = useQueries({
    queries: destinationCountryIds.map((countryId) => ({
      queryKey: ["geography", "cities", countryId],
      queryFn: () => geographyApi.listCities(countryId),
      staleTime: 5 * 60_000,
    })),
  });

  const cityNameById = useMemo(() => {
    const map = new Map<string, string>();
    for (const queryResult of cityQueries) {
      for (const city of queryResult.data ?? []) {
        map.set(city.id, city.name);
      }
    }
    return map;
  }, [cityQueries]);

  const openTripIds = useMemo(
    () => trips.filter((trip) => trip.status === "OPEN").map((trip) => trip.id),
    [trips],
  );

  const availableQueries = useQueries({
    queries: openTripIds.map((tripId) => ({
      queryKey: ["assignments", "available", tripId],
      queryFn: () => assignmentsApi.listAvailableOrders(tripId),
      refetchInterval: 30_000,
    })),
  });

  const availableByTripId = useMemo(() => {
    const map = new Map<string, (typeof availableQueries)[number]>();
    openTripIds.forEach((tripId, index) => {
      const result = availableQueries[index];
      if (result) map.set(tripId, result);
    });
    return map;
  }, [availableQueries, openTripIds]);

  // encargos activos por viaje (para que cada fila muestre su carga)
  const countByTrip = new Map<string, number>();
  for (const a of assignments.data ?? []) {
    if (a.status === "ACCEPTED") {
      countByTrip.set(a.tripId, (countByTrip.get(a.tripId) ?? 0) + 1);
    }
  }

  if (query.isLoading) {
    return <ListSkeleton rows={2} />;
  }

  if (query.isError) {
    return (
      <ErrorState
        title="No se pudieron cargar los viajes"
        error={query.error}
        onRetry={() => void query.refetch()}
      />
    );
  }

  if (trips.length === 0) {
    return (
      <EmptyState
        illustration={<SuitcaseIllustration />}
        title="Sin viajes publicados"
        description="Publica un viaje para ver los encargos disponibles en tu ruta."
        action={
          <Button asChild>
            <Link href="/viajar/nuevo">
              <Plus aria-hidden /> Publicar viaje
            </Link>
          </Button>
        }
      />
    );
  }

  return (
    <div className="space-y-4">
      <ListCard>
        {trips.map((trip) => {
          const claimed = countByTrip.get(trip.id) ?? 0;
          const origin = countryById.get(trip.originCountryId);
          const destination = countryById.get(trip.destinationCountryId);
          const cityName = trip.destinationCityId ? cityNameById.get(trip.destinationCityId) : undefined;

          const available = availableByTripId.get(trip.id);
          const compatibleCount = available?.data?.length ?? 0;

          const canViewAssignments =
            trip.status === "OPEN" || trip.status === "CLOSED" || trip.status === "IN_PROGRESS";

          let matchSummary = "";
          if (trip.status === "OPEN") {
            if (available?.isLoading) {
              matchSummary = "Consultando encargos…";
            } else if (compatibleCount > 0) {
              matchSummary = `${compatibleCount} ${compatibleCount === 1 ? "encargo disponible" : "encargos disponibles"}`;
            } else {
              matchSummary = "Sin encargos disponibles";
            }
          } else if (claimed > 0) {
            matchSummary = `${claimed} ${claimed === 1 ? "encargo en curso" : "encargos en curso"}`;
          } else {
            matchSummary = "Sin encargos en curso";
          }

          return (
            <ListRow
              key={trip.id}
              leading={<IconTile icon={Plane} tone={trip.status === "OPEN" ? "primary" : "neutral"} />}
              title={<TripRoute origin={origin?.name} destination={destination?.name} />}
              meta={
                <span className="flex flex-wrap items-center gap-x-4 gap-y-1">
                  <span className="inline-flex items-center gap-1.5">
                    <CalendarDays aria-hidden className="size-3.5 shrink-0" />
                    Llegada {formatDay(trip.arrivalDate)}
                  </span>
                  {cityName && (
                    <span className="inline-flex items-center gap-1.5">
                      <MapPin aria-hidden className="size-3.5 shrink-0" />
                      {cityName}
                    </span>
                  )}
                  <span className="inline-flex items-center gap-1.5">
                    <Package aria-hidden className="size-3.5 shrink-0" />
                    {matchSummary}
                  </span>
                </span>
              }
              trailing={
                <>
                  <TripStatusBadge status={trip.status} />
                  <div className="flex items-center gap-2">
                    {canViewAssignments && (
                      <Button asChild variant="outline">
                        <Link href={`/viajar/${trip.id}/encargos`}>Ver encargos</Link>
                      </Button>
                    )}

                    {trip.status === "DRAFT" && (
                      <Button disabled={busy} onClick={() => publish.mutate(trip.id)}>
                        Publicar
                      </Button>
                    )}

                    {(trip.status === "DRAFT" || trip.status === "OPEN") && (
                      <DropdownMenu modal={false}>
                        <DropdownMenuTrigger asChild>
                          <Button size="icon" variant="ghost" aria-label="Más acciones">
                            <MoreHorizontal aria-hidden />
                          </Button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align="end" className="w-56">
                          <DropdownMenuItem disabled>Editar viaje (próximamente)</DropdownMenuItem>
                          {trip.status === "OPEN" && (
                            <DropdownMenuItem onSelect={() => setCloseTargetId(trip.id)} disabled={busy}>
                              Cerrar viaje
                            </DropdownMenuItem>
                          )}
                          <DropdownMenuItem
                            variant="destructive"
                            onSelect={() => setCancelTargetId(trip.id)}
                            disabled={busy}
                          >
                            Cancelar viaje
                          </DropdownMenuItem>
                        </DropdownMenuContent>
                      </DropdownMenu>
                    )}
                  </div>
                </>
              }
            />
          );
        })}
      </ListCard>

      {query.hasNextPage && (
        <div className="flex justify-center">
          <Button
            variant="outline"
            disabled={query.isFetchingNextPage}
            onClick={() => query.fetchNextPage()}
          >
            {query.isFetchingNextPage ? "Cargando…" : "Cargar más"}
          </Button>
        </div>
      )}

      <CloseTripDialog
        open={closeTargetId !== null}
        onOpenChange={(open) => !open && setCloseTargetId(null)}
        pending={close.isPending}
        onConfirm={() => {
          if (!closeTargetId) return;
          close.mutate(closeTargetId, { onSettled: () => setCloseTargetId(null) });
        }}
      />
      <CancelTripDialog
        open={cancelTargetId !== null}
        onOpenChange={(open) => !open && setCancelTargetId(null)}
        pending={cancel.isPending}
        claimedCount={cancelTargetId ? (countByTrip.get(cancelTargetId) ?? 0) : 0}
        claimedCountPartial={assignments.hasNextPage}
        onConfirm={() => {
          if (!cancelTargetId) return;
          cancel.mutate(cancelTargetId, { onSettled: () => setCancelTargetId(null) });
        }}
      />
    </div>
  );
}
