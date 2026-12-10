import type { Metadata } from "next";
import { PageContainer } from "@/components/layout/page-container";
import { PageHeader } from "@/components/layout/page-header";
import { RequireRole } from "@/components/layout/require-role";
import { CreateTripForm } from "@/features/trips/components/create-trip-form";

export const metadata: Metadata = { title: "Publicar viaje" };

export default function NewTripPage() {
  return (
    <RequireRole role="TRAVELER">
      <PageContainer size="medium">
        <PageHeader
          back={{ href: "/viajar", label: "Mis viajes" }}
          title="Publicar viaje"
          description="Los encargos disponibles se calculan según la ruta y la fecha de llegada."
        />
        <CreateTripForm />
      </PageContainer>
    </RequireRole>
  );
}
