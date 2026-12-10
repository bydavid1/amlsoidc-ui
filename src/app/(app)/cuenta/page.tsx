"use client";

import { CircleAlert, IdCard, LogOut } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { DetailItem, DetailList } from "@/components/data/detail-list";
import { FormActions, FormSection } from "@/components/layout/form-section";
import { PageContainer } from "@/components/layout/page-container";
import { PageHeader } from "@/components/layout/page-header";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { teamRoleLabel } from "@/features/admin/roles";
import { useAuth } from "@/features/auth/auth-provider";
import { ProfileForm } from "@/features/auth/components/profile-form";
import type { Role } from "@/features/auth/schemas";

function roleLabel(role: Role): string {
  if (role === "BUYER") return "Comprador";
  if (role === "TRAVELER") return "Viajero";
  return teamRoleLabel(role);
}

export default function AccountPage() {
  const { user, hasRole, logout } = useAuth();
  const router = useRouter();
  const missingProfile = !hasRole("BUYER") || !hasRole("TRAVELER");

  async function handleLogout() {
    await logout();
    router.replace("/login");
  }

  return (
    <PageContainer size="narrow">
      <PageHeader title="Mi cuenta" />

      {user && !user.hasCompleteProfile && (
        <Alert variant="info">
          <CircleAlert aria-hidden />
          <AlertTitle>Perfil incompleto</AlertTitle>
          <AlertDescription>
            Nombre y teléfono son obligatorios para crear pedidos y publicar viajes.
          </AlertDescription>
        </Alert>
      )}

      <ProfileForm />

      <FormSection title="Información de la cuenta" icon={IdCard}>
        <DetailList className="-my-3 sm:col-span-2">
          <DetailItem label="Correo electrónico">{user?.email}</DetailItem>
          <DetailItem label="Perfiles">
            <div className="flex flex-wrap items-center gap-2">
              {user?.roles.length ? (
                user.roles.map((role) => (
                  <Badge key={role} variant="secondary">
                    {roleLabel(role)}
                  </Badge>
                ))
              ) : (
                <span className="text-body-text">Sin perfiles activos</span>
              )}
              {missingProfile && (
                <Button asChild variant="link" className="px-0 sm:h-auto">
                  <Link href="/onboarding">Activar perfil</Link>
                </Button>
              )}
            </div>
          </DetailItem>
          <DetailItem label="Estado de la cuenta">
            <span
              className={
                user?.status === "ACTIVE"
                  ? "font-medium text-semantic-up"
                  : "font-medium text-semantic-down"
              }
            >
              {user?.status === "ACTIVE" ? "Activa" : "Suspendida"}
            </span>
          </DetailItem>
        </DetailList>
        <FormActions className="border-t border-hairline-soft pt-5 sm:col-span-2">
          <Button variant="outline" onClick={handleLogout}>
            <LogOut aria-hidden /> Cerrar sesión
          </Button>
        </FormActions>
      </FormSection>
    </PageContainer>
  );
}
