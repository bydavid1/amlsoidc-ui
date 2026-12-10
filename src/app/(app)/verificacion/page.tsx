import type { Metadata } from "next";
import { PageContainer } from "@/components/layout/page-container";
import { PageHeader } from "@/components/layout/page-header";
import { TravelerTabs } from "@/components/layout/traveler-tabs";
import { KycVerification } from "@/features/kyc/components/kyc-verification";

export const metadata: Metadata = { title: "Verificación de identidad" };

export default function VerificacionPage() {
  return (
    <PageContainer size="medium">
      <TravelerTabs />
      <PageHeader
        title="Verificación de identidad"
        description="Requerida para reclamar encargos. Documento de identidad y selfie."
      />
      <KycVerification />
    </PageContainer>
  );
}
