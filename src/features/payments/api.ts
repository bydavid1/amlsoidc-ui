"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { z } from "zod";
import { apiGet, apiPost } from "@/lib/api/client";
import { ApiError } from "@/lib/api/types";

export const paymentSchema = z.object({
  status: z.enum(["PENDING", "PAID", "FAILED", "REFUND_DUE", "REFUNDED"]),
  amount: z.coerce.number(),
  currency: z.string(),
  paidAt: z.string().nullable(),
});
export type Payment = z.infer<typeof paymentSchema>;

export const paymentsApi = {
  async get(orderId: string): Promise<Payment | null> {
    const data = await apiGet<Payment | null>(`/orders/${orderId}/payment`);
    return data ? paymentSchema.parse(data) : null;
  },
  checkout(orderId: string): Promise<{ checkoutUrl: string; amount: number; currency: string }> {
    return apiPost(`/orders/${orderId}/payment/checkout`);
  },
  /**
   * Resolución del checkout SANDBOX (R-01): endpoint autenticado del comprador,
   * con verificación de propiedad en la API. Solo existe con el proveedor sandbox,
   * que no puede arrancar en producción. Ningún secreto viaja al navegador.
   */
  async confirmSandbox(orderId: string, approved: boolean): Promise<Payment> {
    return paymentSchema.parse(
      await apiPost<Payment>(`/orders/${orderId}/payment/sandbox-confirm`, { approved }),
    );
  },
};

/**
 * Pago del pedido (`null` si no se ha iniciado). `poll` refresca cada 30 s
 * mientras el pedido siga activo; un reembolso en curso (`REFUND_DUE`) también
 * se refresca, para reflejar `REFUNDED` cuando Operaciones lo registre.
 */
export function usePayment(orderId: string, options?: { enabled?: boolean; poll?: boolean }) {
  return useQuery({
    queryKey: ["payments", orderId],
    queryFn: () => paymentsApi.get(orderId),
    enabled: options?.enabled ?? true,
    refetchInterval: (query) =>
      options?.poll || query.state.data?.status === "REFUND_DUE" ? 30_000 : false,
  });
}

/** Aprobar o rechazar el pago en el checkout sandbox. */
export function useConfirmSandboxPayment(orderId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (approved: boolean) => paymentsApi.confirmSandbox(orderId, approved),
    onSuccess: (payment) => {
      void queryClient.invalidateQueries({ queryKey: ["payments", orderId] });
      void queryClient.invalidateQueries({ queryKey: ["orders", "detail", orderId] });
      void queryClient.invalidateQueries({ queryKey: ["orders", "list"] });
      if (payment.status === "PAID") {
        toast.success("Pago aprobado (sandbox).");
      } else {
        toast.error("Pago rechazado (sandbox).");
      }
    },
    onError: (error) => {
      if (error instanceof ApiError) {
        if (error.code === "PAYMENT_NOT_STARTED") {
          toast.error("El pago no se ha iniciado. Inicia el checkout desde el pedido.");
          return;
        }
        if (error.code === "NOT_FOUND") {
          toast.error("Checkout sandbox no disponible para este pedido.");
          return;
        }
        if (error.status === 409) {
          toast.info("El estado del pago cambió. Se actualizó la información.");
          void queryClient.invalidateQueries({ queryKey: ["payments", orderId] });
          return;
        }
      }
      toast.error("No se pudo procesar el pago sandbox.");
    },
  });
}

/** Inicia el checkout y redirige al proveedor. */
export function useStartCheckout(orderId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: () => paymentsApi.checkout(orderId),
    onSuccess: (session) => {
      void queryClient.invalidateQueries({ queryKey: ["payments", orderId] });
      window.location.assign(session.checkoutUrl);
    },
    onError: (error) => {
      if (error instanceof ApiError && error.code === "ALREADY_PAID") {
        toast.info("El pedido ya está pagado.");
        void queryClient.invalidateQueries({ queryKey: ["payments", orderId] });
        return;
      }
      // 409: el pedido cambió de estado (p. ej., se canceló o volvió a pendiente). Se avisa y se refresca.
      if (error instanceof ApiError && error.code === "ORDER_NOT_PAYABLE") {
        toast.error("El pedido no admite pagos en su estado actual. Se actualizó la información.");
        void queryClient.invalidateQueries({ queryKey: ["payments", orderId] });
        void queryClient.invalidateQueries({ queryKey: ["orders", "detail", orderId] });
        return;
      }
      toast.error("No se pudo iniciar el pago. Intenta de nuevo.");
    },
  });
}
