"use client";

import {
  useInfiniteQuery,
  useMutation,
  useQuery,
  useQueryClient,
} from "@tanstack/react-query";
import { toast } from "sonner";
import { ApiError } from "@/lib/api/types";
import { tripsApi } from "./api";

export function useTrip(tripId: string) {
  return useQuery({
    queryKey: ["trips", "detail", tripId],
    queryFn: () => tripsApi.get(tripId),
  });
}

export function useCloseTrip() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: tripsApi.close,
    onSuccess: () => {
      toast.success("Viaje cerrado. No admite nuevos encargos; los encargos reclamados continúan.");
      void queryClient.invalidateQueries({ queryKey: ["trips"] });
      void queryClient.invalidateQueries({ queryKey: ["assignments"] });
    },
    onError: (error) => {
      if (error instanceof ApiError && error.status === 409) {
        toast.error("El viaje ya no está publicado.");
        void queryClient.invalidateQueries({ queryKey: ["trips"] });
        return;
      }
      toast.error("No se pudo cerrar el viaje.");
    },
  });
}

const PAGE_SIZE = 10;

export function useMyTrips(status?: string) {
  return useInfiniteQuery({
    queryKey: ["trips", "list", { status: status ?? "ALL" }],
    queryFn: ({ pageParam }) =>
      tripsApi.list({ limit: PAGE_SIZE, cursor: pageParam ?? undefined, status }),
    initialPageParam: null as string | null,
    getNextPageParam: (last) => last.nextCursor,
  });
}

export function usePublishTrip() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: tripsApi.publish,
    onSuccess: () => {
      toast.success("Viaje publicado. Consulta los encargos compatibles desde el viaje.");
      void queryClient.invalidateQueries({ queryKey: ["trips"] });
    },
    onError: (error) => {
      if (error instanceof ApiError && error.status === 409) {
        toast.error("El viaje ya no está en borrador.");
        void queryClient.invalidateQueries({ queryKey: ["trips"] });
        return;
      }
      toast.error("No se pudo publicar el viaje.");
    },
  });
}

export function useCancelTrip() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: tripsApi.cancel,
    onSuccess: (result) => {
      const n = result.affectedOrderIds.length;
      toast.success(
        n > 0
          ? `Viaje cancelado. Encargos afectados: ${n}.`
          : "Viaje cancelado.",
      );
      void queryClient.invalidateQueries({ queryKey: ["trips"] });
      void queryClient.invalidateQueries({ queryKey: ["assignments"] });
    },
    onError: (error) => {
      if (error instanceof ApiError && error.status === 409) {
        toast.error("Este viaje ya no se puede cancelar.");
        void queryClient.invalidateQueries({ queryKey: ["trips"] });
        return;
      }
      toast.error("No se pudo cancelar el viaje.");
    },
  });
}
