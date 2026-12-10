import { Plus } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { PageContainer } from "@/components/layout/page-container";
import { PageHeader } from "@/components/layout/page-header";
import { RequireRole } from "@/components/layout/require-role";
import { Button } from "@/components/ui/button";
import { RecommendedProducts } from "@/features/catalog/components/recommended-products";
import { OrderList } from "@/features/orders/components/order-list";

export const metadata: Metadata = { title: "Pedidos" };

export default function BuyerSpacePage() {
  return (
    <RequireRole role="BUYER">
      <PageContainer size="medium">
        <PageHeader
          title="Pedidos"
          actions={
            <Button asChild>
              <Link href="/comprar/nuevo">
                <Plus aria-hidden /> Nuevo pedido
              </Link>
            </Button>
          }
        />
        <OrderList />
        <RecommendedProducts />
      </PageContainer>
    </RequireRole>
  );
}
