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
import { Skeleton } from "@/components/ui/skeleton";
import { teamRoleLabel } from "@/features/admin/roles";
import { useAuth } from "@/features/auth/auth-provider";
import { ProfileForm } from "@/features/auth/components/profile-form";
import type { Role } from "@/features/auth/schemas";
import { useMyKycCase } from "@/features/kyc/api";
import { kycStatusDisplay, needsIdentityVerification } from "@/features/profiles/kyc-status";
import { cn } from "@/lib/utils";

function roleLabel(role: Role): string {
  if (role === "BUYER") return "Comprador";
  if (role === "TRAVELER") return "Viajero";
  return teamRoleLabel(role);
}

/**
 * Verificación de identidad del viajero (requerida para reclamar el primer
 * pedido). Solo se monta con el rol TRAVELER: el endpoint lo exige.
 */
function IdentityVerificationItem() {
  const kyc = useMyKycCase();

  let content: React.ReactNode;
  if (kyc.isLoading) {
    content = <Skeleton aria-label="Cargando verificación" className="h-5 w-40" />;
  } else if (kyc.isError) {
    content = (
      <span className="flex flex-wrap items-center gap-x-3">
        <span className="text-body-text">No se pudo cargar el estado.</span>
        <Button variant="link" className="px-0 sm:h-auto" onClick={() => void kyc.refetch()}>
          Reintentar
        </Button>
      </span>
    );
  } else {
    const status = kyc.data?.status ?? null;
    const display = kycStatusDisplay(status);
    content = (
      <span className="flex flex-wrap items-center gap-x-3 gap-y-1">
        <span className={cn("font-medium", display.className)}>{display.label}</span>
        {needsIdentityVerification(status) && (
          <Button asChild variant="link" className="px-0 sm:h-auto">
            <Link href="/verificacion">Verificar identidad</Link>
          </Button>
        )}
      </span>
    );
  }

  return <DetailItem label="Verificación de identidad">{content}</DetailItem>;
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
          {hasRole("TRAVELER") && <IdentityVerificationItem />}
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
