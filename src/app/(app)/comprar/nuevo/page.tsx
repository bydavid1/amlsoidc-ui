import type { Metadata } from "next";
import { Suspense } from "react";
import { PageContainer } from "@/components/layout/page-container";
import { PageHeader } from "@/components/layout/page-header";
import { RequireRole } from "@/components/layout/require-role";
import { CreateOrderForm } from "@/features/orders/components/create-order-form";

export const metadata: Metadata = { title: "Nuevo pedido" };

export default function NewOrderPage() {
  return (
    <RequireRole role="BUYER">
      <PageContainer size="narrow">
        <PageHeader
          back={{ href: "/comprar", label: "Pedidos" }}
          title="Nuevo pedido"
          description="El pedido queda disponible para los viajeros con viaje publicado en la ruta."
        />
        <Suspense>
          <CreateOrderForm />
        </Suspense>
      </PageContainer>
    </RequireRole>
  );
}
