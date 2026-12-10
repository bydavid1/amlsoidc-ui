"use client";

import { useParams } from "next/navigation";
import { AdminOrderDetail } from "@/features/admin/components/admin-order-detail";

export default function AdminOperationOrderDetailPage() {
  const params = useParams<{ orderId: string }>();

  return <AdminOrderDetail orderId={params.orderId} />;
}
