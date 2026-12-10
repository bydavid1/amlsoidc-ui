import { Plus } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { PageContainer } from "@/components/layout/page-container";
import { PageHeader } from "@/components/layout/page-header";
import { RequireRole } from "@/components/layout/require-role";
import { TravelerTabs } from "@/components/layout/traveler-tabs";
import { Button } from "@/components/ui/button";
import { KycClaimNotice } from "@/features/kyc/components/kyc-claim-notice";
import { TripList } from "@/features/trips/components/trip-list";

export const metadata: Metadata = { title: "Mis viajes" };

export default function TravelerSpacePage() {
  return (
    <RequireRole role="TRAVELER">
      <PageContainer size="medium">
        <TravelerTabs />
        <PageHeader
          title="Mis viajes"
          actions={
            <Button asChild>
              <Link href="/viajar/nuevo">
                <Plus aria-hidden /> Publicar viaje
              </Link>
            </Button>
          }
        />
        <KycClaimNotice />
        <TripList />
      </PageContainer>
    </RequireRole>
  );
}
