"use client";

import { FlaskConical } from "lucide-react";
import { useParams, useRouter, useSearchParams } from "next/navigation";
import { Suspense } from "react";
import { PaymentIllustration } from "@/components/illustrations/spot";
import { PageContainer } from "@/components/layout/page-container";
import { PageHeader } from "@/components/layout/page-header";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { formatMoney } from "@/features/orders/components/order-format";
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

  const amount = Number(search.get("amount") ?? 0);
  const currency = search.get("currency") ?? "USD";

  function resolve(approved: boolean) {
    confirm.mutate(approved, {
      onSuccess: () => router.replace(`/comprar/${params.orderId}`),
    });
  }

  return (
    <PageContainer size="narrow" className="max-w-[560px]">
      <PageHeader
        back={{ href: `/comprar/${params.orderId}`, label: "Pedido" }}
        title="Pago del pedido"
      />

      <section
        aria-labelledby="sandbox-amount-label"
        className="flex flex-col items-center gap-6 rounded-[24px] border border-hairline bg-card px-5 py-8 text-center sm:px-8 sm:py-10"
      >
        <Badge variant="secondary">
          <FlaskConical aria-hidden /> Entorno de pruebas
        </Badge>
        <div className="h-28 w-40 text-primary">
          <PaymentIllustration />
        </div>
        <div className="space-y-1">
          <p id="sandbox-amount-label" className="body-sm text-body-text">
            Total a pagar
          </p>
          <p className="number-display text-4xl text-ink">
            {formatMoney(Number.isFinite(amount) ? amount : 0, currency)}{" "}
            <span className="text-base text-body-text">{currency}</span>
          </p>
          <p className="caption text-body-text">Producto y servicio incluidos. Sin cargo real.</p>
        </div>
        <div className="w-full space-y-3">
          <Button
            size="lg"
            className="w-full"
            disabled={confirm.isPending}
            onClick={() => resolve(true)}
          >
            {confirm.isPending ? "Procesando…" : "Aprobar pago"}
          </Button>
          <Button
            variant="ghost"
            className="w-full text-semantic-down hover:text-semantic-down"
            disabled={confirm.isPending}
            onClick={() => resolve(false)}
          >
            Rechazar pago
          </Button>
        </div>
      </section>
    </PageContainer>
  );
}

export default function SandboxCheckoutPage() {
  return (
    <Suspense>
      <SandboxCheckout />
    </Suspense>
  );
}
