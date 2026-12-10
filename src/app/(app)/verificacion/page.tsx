import type { Metadata } from "next";
import { PageContainer } from "@/components/layout/page-container";
import { PageHeader } from "@/components/layout/page-header";
import { RequireRole } from "@/components/layout/require-role";
import { TravelerTabs } from "@/components/layout/traveler-tabs";
import { KycVerification } from "@/features/kyc/components/kyc-verification";

export const metadata: Metadata = { title: "Verificación de identidad" };

/** Solo viajeros: el expediente KYC exige el perfil de viajero (`TRAVELER_PROFILE_REQUIRED`). */
export default function VerificacionPage() {
  return (
    <RequireRole role="TRAVELER">
      <PageContainer size="medium">
        <TravelerTabs />
        <PageHeader
          title="Verificación de identidad"
          description="Requerida para reclamar encargos. Documento de identidad y selfie."
        />
        <KycVerification />
      </PageContainer>
    </RequireRole>
  );
}
