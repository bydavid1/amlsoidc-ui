"use client";

import { CircleDollarSign } from "lucide-react";
import { useParams, useRouter, useSearchParams } from "next/navigation";
import { Suspense } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { useConfirmSandboxPayment } from "@/features/payments/api";

/**
 * Checkout SANDBOX (solo desarrollo/piloto sin pasarela): simula la página
 * de pago del proveedor. La resolución va por un endpoint autenticado del
 * comprador (`POST /orders/:id/payment/sandbox-confirm`); el navegador no
 * conoce ningún secreto del webhook (R-01). La pasarela real reemplaza esta URL.
 */
function SandboxCheckout() {
  const params = useParams<{ orderId: string }>();
  const search = useSearchParams();
  const router = useRouter();
  const confirm = useConfirmSandboxPayment(params.orderId);

  const amount = search.get("amount");
  const currency = search.get("currency") ?? "USD";

  function resolve(approved: boolean) {
    confirm.mutate(approved, {
      onSuccess: () => router.replace(`/comprar/${params.orderId}`),
    });
  }

  return (
    <div className="mx-auto flex min-h-[60vh] max-w-md items-center px-6">
      <Card className="w-full rounded-[24px] border-hairline shadow-none">
        <CardContent className="space-y-6 p-8 text-center">
          <span className="mx-auto flex size-14 items-center justify-center rounded-full bg-surface-strong">
            <CircleDollarSign className="size-7 text-primary" />
          </span>
          <div className="space-y-1">
            <p className="caption-strong uppercase tracking-wide text-muted-foreground">
              Checkout de prueba (sandbox)
            </p>
            <p className="display-sm text-ink">
              ${Number(amount ?? 0).toFixed(2)} {currency}
            </p>
            <p className="body-sm text-body-text">Total del pedido (producto + servicio)</p>
          </div>
          <div className="space-y-3">
            <Button
              className="h-12 w-full rounded-full font-semibold"
              disabled={confirm.isPending}
              onClick={() => resolve(true)}
            >
              Aprobar pago
            </Button>
            <Button
              variant="secondary"
              className="h-12 w-full rounded-full font-semibold text-semantic-down"
              disabled={confirm.isPending}
              onClick={() => resolve(false)}
            >
              Rechazar pago
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}

export default function SandboxCheckoutPage() {
  return (
    <Suspense>
      <SandboxCheckout />
    </Suspense>
  );
}
