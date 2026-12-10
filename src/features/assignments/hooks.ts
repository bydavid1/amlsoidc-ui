"use client";

import {
  type InfiniteData,
  useInfiniteQuery,
  useMutation,
  useQuery,
  useQueryClient,
} from "@tanstack/react-query";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { ApiError, type CursorPage } from "@/lib/api/types";
import { type Assignment, assignmentsApi } from "./api";

/**
 * Tamaño de página de `GET /assignments`. Se mantiene en 50 (el tope que tenía la
 * consulta sin paginar) para que los conteos derivados de la primera página
 * (viajes, diálogo de cancelación, aviso de KYC) no cambien.
 */
const MY_ASSIGNMENTS_PAGE_SIZE = 50;

/** Une las páginas cargadas; descarta repetidos si una página se desplazó entre peticiones. */
function flattenAssignmentPages(data: InfiniteData<CursorPage<Assignment>, string | null>): Assignment[] {
  const seen = new Set<string>();
  const items: Assignment[] = [];
  for (const page of data.pages) {
    for (const item of page.items) {
      if (seen.has(item.id)) continue;
      seen.add(item.id);
      items.push(item);
    }
  }
  return items;
}

/**
 * Encargos reclamados por el viajero, paginados por cursor (R-06). `data` es la
 * lista de las páginas cargadas; `hasNextPage` indica que hay más en la API y
 * los conteos derivados son parciales. La clave cuelga de `["assignments"]`,
 * así que las invalidaciones existentes la refrescan (todas las páginas).
 */
export function useMyAssignments() {
  return useInfiniteQuery({
    queryKey: ["assignments", "mine", "pages"],
    queryFn: ({ pageParam }) =>
      assignmentsApi.listMine({ limit: MY_ASSIGNMENTS_PAGE_SIZE, cursor: pageParam ?? undefined }),
    initialPageParam: null as string | null,
    getNextPageParam: (last) => last.nextCursor,
    select: flattenAssignmentPages,
    refetchInterval: 30_000,
  });
}

/** Encargos disponibles para un viaje; polling para ver nuevos pedidos. */
export function useAvailableOrders(tripId: string) {
  return useQuery({
    queryKey: ["assignments", "available", tripId],
    queryFn: () => assignmentsApi.listAvailableOrders(tripId),
    refetchInterval: 30_000,
  });
}

export function useClaimOrder(tripId: string) {
  const queryClient = useQueryClient();
  const router = useRouter();
  return useMutation({
    mutationFn: (orderId: string) => assignmentsApi.claim(tripId, orderId),
    onSuccess: () => {
      toast.success("Encargo reclamado.");
      void queryClient.invalidateQueries({ queryKey: ["assignments"] });
    },
    onError: (error) => {
      if (error instanceof ApiError) {
        switch (error.code) {
          case "KYC_REQUIRED":
            toast.error("Verificación de identidad requerida para reclamar el primer encargo.", {
              action: { label: "Verificar identidad", onClick: () => router.push("/verificacion") },
              duration: 8000,
            });
            return;
          case "TRAVELER_LIMIT_EXCEEDED":
            // R-05: el valor del encargo supera el límite asignado al viajero por Operaciones
            toast.error("El valor de este encargo supera el límite asignado a tu cuenta.");
            void queryClient.invalidateQueries({ queryKey: ["assignments", "available", tripId] });
            return;
          case "BLOCKED_DOCUMENT":
            toast.error("Tu documento de identidad no está habilitado. Contacta a soporte.");
            return;
          case "TRAVELER_PROFILE_REQUIRED":
            toast.error("Activa el perfil de viajero para reclamar encargos.");
            return;
          case "TRIP_NOT_OPEN":
            toast.error("El viaje debe estar publicado para reclamar encargos.");
            void queryClient.invalidateQueries({ queryKey: ["trips"] });
            return;
          case "ORDER_ALREADY_TAKEN":
            toast.error("Otro viajero reclamó este encargo primero.");
            void queryClient.invalidateQueries({ queryKey: ["assignments"] });
            return;
          case "ORDER_NOT_COMPATIBLE":
            toast.error("Este encargo no es compatible con la ruta o la fecha del viaje.");
            void queryClient.invalidateQueries({ queryKey: ["assignments"] });
            return;
        }
        if (error.status === 409) {
          toast.error("Este encargo ya no está disponible.");
          void queryClient.invalidateQueries({ queryKey: ["assignments"] });
          return;
        }
      }
      toast.error("No se pudo reclamar el encargo.");
    },
  });
}

function useAssignmentAction(
  action: (id: string) => Promise<unknown>,
  successMessage: string,
) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: action,
    onSuccess: () => {
      toast.success(successMessage);
      void queryClient.invalidateQueries({ queryKey: ["assignments"] });
    },
    onError: (error) => {
      if (error instanceof ApiError && error.code === "PAYMENT_REQUIRED") {
        toast.error("El comprador aún no ha pagado el pedido.");
        void queryClient.invalidateQueries({ queryKey: ["assignments"] });
        return;
      }
      if (error instanceof ApiError && error.code === "RECEIVING_ADDRESS_MISSING") {
        toast.error("Registra la dirección de recepción antes de continuar.");
        return;
      }
      if (error instanceof ApiError && error.status === 409) {
        toast.error("El encargo cambió de estado. Se actualizó la información.");
        void queryClient.invalidateQueries({ queryKey: ["assignments"] });
        return;
      }
      toast.error("No se pudo completar la acción.");
    },
  });
}

export function useMarkReceived() {
  return useAssignmentAction(assignmentsApi.markReceived, "Paquete marcado como recibido.");
}
export function useMarkInTransit() {
  return useAssignmentAction(assignmentsApi.markInTransit, "Encargo marcado en tránsito.");
}
export function useConfirmPurchase() {
  return useAssignmentAction(assignmentsApi.confirmPurchase, "Compra confirmada.");
}
export function useConfirmDirectDelivery() {
  return useAssignmentAction(
    assignmentsApi.confirmDirectDelivery,
    "Entrega registrada.",
  );
}
export function useSetReceivingAddress() {
  return useAssignmentAction2(
    (vars: { id: string; addressLine: string }) =>
      assignmentsApi.setReceivingAddress(vars.id, vars.addressLine),
    "Dirección de recepción registrada.",
  );
}

function useAssignmentAction2<TVars>(
  action: (vars: TVars) => Promise<unknown>,
  successMessage: string,
) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: action,
    onSuccess: () => {
      toast.success(successMessage);
      void queryClient.invalidateQueries({ queryKey: ["assignments"] });
    },
    onError: (error) => {
      if (error instanceof ApiError && error.status === 409) {
        toast.error("El encargo cambió de estado. Se actualizó la información.");
        void queryClient.invalidateQueries({ queryKey: ["assignments"] });
        return;
      }
      toast.error("No se pudo completar la acción.");
    },
  });
}
