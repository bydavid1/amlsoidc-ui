"use client";

import { useParams } from "next/navigation";
import { KycCaseDetail } from "@/features/admin/components/kyc-case-detail";

export default function AdminKycCaseDetailPage() {
  const params = useParams<{ caseId: string }>();

  return <KycCaseDetail caseId={params.caseId} />;
}
