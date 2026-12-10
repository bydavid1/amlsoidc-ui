import type { Metadata } from "next";
import { PageContainer } from "@/components/layout/page-container";
import { PageHeader } from "@/components/layout/page-header";
import { RequireRole } from "@/components/layout/require-role";
import { TravelerTabs } from "@/components/layout/traveler-tabs";
import { AssignmentBoard } from "@/features/assignments/components/assignment-board";

export const metadata: Metadata = { title: "Mis encargos" };

export default function MyAssignmentsPage() {
  return (
    <RequireRole role="TRAVELER">
      <PageContainer size="medium">
        <TravelerTabs />
        <PageHeader
          title="Mis encargos"
          description="Los encargos disponibles se consultan desde cada viaje publicado."
        />
        <AssignmentBoard />
      </PageContainer>
    </RequireRole>
  );
}
