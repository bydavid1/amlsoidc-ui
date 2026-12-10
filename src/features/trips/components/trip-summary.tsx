"use client";

import { CalendarDays, MapPin, Plane } from "lucide-react";
import { ListCard, ListRow } from "@/components/data/list-card";
import { IconTile } from "@/components/feedback/icon-tile";
import { useCities, useCorridors } from "@/features/geography/api";
import { Trip } from "../schemas";
import { formatDay } from "./trip-format";
import { TripRoute } from "./trip-route";
import { TripStatusBadge } from "./trip-status-badge";

/** Ficha breve del viaje: ruta, fecha de llegada, ciudad y estado. */
export function TripSummary({ trip }: { trip: Trip }) {
  const corridors = useCorridors();
  const cities = useCities(trip.destinationCityId ? trip.destinationCountryId : null);

  const countries = new Map<string, string>();
  for (const corridor of corridors.data ?? []) {
    countries.set(corridor.origin.id, corridor.origin.name);
    countries.set(corridor.destination.id, corridor.destination.name);
  }
  const cityName = trip.destinationCityId
    ? cities.data?.find((city) => city.id === trip.destinationCityId)?.name
    : undefined;

  return (
    <ListCard>
      <ListRow
        leading={<IconTile icon={Plane} tone={trip.status === "OPEN" ? "primary" : "neutral"} />}
        title={
          <TripRoute
            origin={countries.get(trip.originCountryId)}
            destination={countries.get(trip.destinationCountryId)}
          />
        }
        meta={
          <span className="flex flex-wrap items-center gap-x-4 gap-y-1">
            <span className="inline-flex items-center gap-1.5">
              <CalendarDays aria-hidden className="size-3.5 shrink-0" />
              Llegada {formatDay(trip.arrivalDate, "d 'de' MMMM yyyy")}
            </span>
            {cityName && (
              <span className="inline-flex items-center gap-1.5">
                <MapPin aria-hidden className="size-3.5 shrink-0" />
                {cityName}
              </span>
            )}
          </span>
        }
        trailing={<TripStatusBadge status={trip.status} />}
      />
    </ListCard>
  );
}
