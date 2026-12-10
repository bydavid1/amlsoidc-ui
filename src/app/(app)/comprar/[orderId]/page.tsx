"use client";

import { useParams } from "next/navigation";
import { PageContainer } from "@/components/layout/page-container";
import { RequireRole } from "@/components/layout/require-role";
import { OrderDetail } from "@/features/orders/components/order-detail";

export default function OrderDetailPage() {
  const params = useParams<{ orderId: string }>();

  return (
    <RequireRole role="BUYER">
      <PageContainer size="medium">
        <OrderDetail orderId={params.orderId} />
      </PageContainer>
    </RequireRole>
  );
}
