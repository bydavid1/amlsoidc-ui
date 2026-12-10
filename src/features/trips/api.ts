import { z } from "zod";
import { apiGet, apiGetWithMeta, apiPost } from "@/lib/api/client";
import { CursorPage } from "@/lib/api/types";
import { Trip, TripListRow, tripListRowSchema, tripSchema } from "./schemas";

export interface CreateTripInput {
  originCountryId: string;
  destinationCountryId: string;
  destinationCityId?: string;
  arrivalDate: string;
}

export const tripsApi = {
  async create(input: CreateTripInput): Promise<Trip> {
    return tripSchema.parse(await apiPost<Trip>("/trips", input));
  },

  async list(params: {
    limit: number;
    cursor?: string;
    status?: string;
  }): Promise<CursorPage<TripListRow>> {
    const { data, meta } = await apiGetWithMeta<TripListRow[]>("/trips", params);
    return {
      items: z.array(tripListRowSchema).parse(data),
      nextCursor: meta.nextCursor ?? null,
    };
  },

  async get(tripId: string): Promise<Trip> {
    return tripSchema.parse(await apiGet<Trip>(`/trips/${tripId}`));
  },

  async publish(tripId: string): Promise<Trip> {
    return tripSchema.parse(await apiPost<Trip>(`/trips/${tripId}/publish`));
  },

  /** Cerrar ≠ cancelar: ya tomó sus encargos; deja de ver disponibles. */
  async close(tripId: string): Promise<Trip> {
    return tripSchema.parse(await apiPost<Trip>(`/trips/${tripId}/close`));
  },

  /** Cancela los assignments activos: los pedidos vuelven a PENDING_ASSIGNMENT (o a DISPUTED si ya se compraron). */
  cancel(tripId: string): Promise<{ affectedOrderIds: string[] }> {
    return apiPost(`/trips/${tripId}/cancel`);
  },
};
