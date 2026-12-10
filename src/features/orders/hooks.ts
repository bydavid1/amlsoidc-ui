"use client";

import {
  useInfiniteQuery,
  useMutation,
  useQueries,
  useQuery,
  useQueryClient,
} from "@tanstack/react-query";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { ApiError } from "@/lib/api/types";
import { ordersApi } from "./api";
import { isQuotablePrice, SIZE_CATEGORIES } from "./order-prefill";
import type { SizeCategory } from "./schemas";

const PAGE_SIZE = 10;

/** Estados en los que el pedido todavía cambia sin intervención del comprador. */
export const ACTIVE_ORDER_STATUSES: ReadonlySet<string> = new Set([
  "PENDING_ASSIGNMENT",
  "ASSIGNED",
  "SOURCING",
  "IN_TRANSIT",
  "READY_FOR_DELIVERY",
  "DELIVERED",
  "DISPUTED",
]);

/** Espera entre la última tecla del precio y la cotización. */
const QUOTE_DEBOUNCE_MS = 400;

export function useMyOrders(status?: string) {
  return useInfiniteQuery({
    queryKey: ["orders", "list", { status: status ?? "ALL" }],
    queryFn: ({ pageParam }) =>
      ordersApi.list({ limit: PAGE_SIZE, cursor: pageParam ?? undefined, status }),
    initialPageParam: null as string | null,
    getNextPageParam: (last) => last.nextCursor,
  });
}

export function useOrder(orderId: string, options?: { poll?: boolean }) {
  return useQuery({
    queryKey: ["orders", "detail", orderId],
    queryFn: () => ordersApi.get(orderId),
    // sin websockets en el MVP: el detalle se refresca por polling mientras
    // el pedido siga activo; un pedido cerrado no vuelve a cambiar
    refetchInterval: (query) =>
      options?.poll && (!query.state.data || ACTIVE_ORDER_STATUSES.has(query.state.data.status))
        ? 30_000
        : false,
  });
}

function useDebouncedValue<T>(value: T, delayMs: number): T {
  const [debounced, setDebounced] = useState(value);
  useEffect(() => {
    const timer = setTimeout(() => setDebounced(value), delayMs);
    return () => clearTimeout(timer);
  }, [value, delayMs]);
  return debounced;
}

export interface SizeQuote {
  total: number | undefined;
  loading: boolean;
}

/**
 * Total estimado de cada tamaño para un precio (`GET /pricing/quote`, una
 * consulta por tamaño). El precio se cotiza tras `QUOTE_DEBOUNCE_MS` sin cambios;
 * mientras tanto, la opción figura como cargando.
 */
export function useSizeQuotes(price: number | undefined): Record<SizeCategory, SizeQuote> {
  const debounced = useDebouncedValue(price, QUOTE_DEBOUNCE_MS);
  const quotable = isQuotablePrice(debounced);
  const settling = isQuotablePrice(price) && price !== debounced;
  const results = useQueries({
    queries: SIZE_CATEGORIES.map((size) => ({
      queryKey: ["pricing", "quote", debounced, size],
      queryFn: () => ordersApi.quote(debounced as number, size),
      enabled: quotable,
      staleTime: 5 * 60_000,
    })),
  });
  return Object.fromEntries(
    SIZE_CATEGORIES.map((size, index) => {
      const result = results[index];
      return [
        size,
        {
          total: !settling && quotable ? result?.data?.estimatedTotal : undefined,
          loading: settling || (quotable && !!result?.isLoading),
        },
      ];
    }),
  ) as Record<SizeCategory, SizeQuote>;
}

/**
 * Mutación de acción sobre un pedido. Ante 409 (transición inválida por
 * carrera con la otra parte) NO es un bug: se re-fetch-ea y se explica.
 */
function useOrderAction(action: (orderId: string) => Promise<unknown>, successMessage: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: action,
    onSuccess: (_data, orderId) => {
      toast.success(successMessage);
      void queryClient.invalidateQueries({ queryKey: ["orders", "detail", orderId] });
      void queryClient.invalidateQueries({ queryKey: ["orders", "list"] });
      // cancelar un pedido pagado pasa el cobro a REFUND_DUE
      void queryClient.invalidateQueries({ queryKey: ["payments", orderId] });
    },
    onError: (error, orderId) => {
      if (error instanceof ApiError && error.code === "BUYER_PROFILE_REQUIRED") {
        toast.error("Activa el perfil de comprador para operar pedidos.");
        return;
      }
      if (error instanceof ApiError && error.status === 409) {
        toast.error("El pedido cambió de estado. Se actualizó la información.");
        void queryClient.invalidateQueries({ queryKey: ["orders", "detail", orderId] });
        void queryClient.invalidateQueries({ queryKey: ["orders", "list"] });
        void queryClient.invalidateQueries({ queryKey: ["payments", orderId] });
        return;
      }
      toast.error("No se pudo completar la acción. Intenta de nuevo.");
    },
  });
}

export function useConfirmDelivery() {
  return useOrderAction(
    ordersApi.confirmDelivery,
    "Entrega confirmada. Ya puedes calificar el pedido.",
  );
}

export function useCancelOrder() {
  return useOrderAction(ordersApi.cancel, "Pedido cancelado.");
}
