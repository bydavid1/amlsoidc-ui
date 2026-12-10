"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { toast } from "sonner";
import { PackageIllustration, SuitcaseIllustration } from "@/components/illustrations/spot";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/features/auth/auth-provider";
import { Role } from "@/features/auth/schemas";
import { profilesApi } from "@/features/profiles/api";

const COPY: Record<
  "BUYER" | "TRAVELER",
  { title: string; body: string; cta: string; illustration: React.ReactNode }
> = {
  BUYER: {
    title: "Perfil de comprador inactivo",
    body: "Activa el perfil de comprador para crear pedidos.",
    cta: "Activar perfil de comprador",
    illustration: <PackageIllustration />,
  },
  TRAVELER: {
    title: "Perfil de viajero inactivo",
    body: "Activa el perfil de viajero para publicar viajes y reclamar pedidos.",
    cta: "Activar perfil de viajero",
    illustration: <SuitcaseIllustration />,
  },
};

/**
 * Guard de espacio: si el usuario no tiene el rol, ofrece activarlo en el
 * momento (la activación es idempotente y otorga el rol en el backend).
 */
export function RequireRole({
  role,
  children,
}: {
  role: Extract<Role, "BUYER" | "TRAVELER">;
  children: React.ReactNode;
}) {
  const { hasRole, refreshUser } = useAuth();
  const router = useRouter();
  const [activating, setActivating] = useState(false);

  if (hasRole(role)) return <>{children}</>;

  const copy = COPY[role];

  async function activate() {
    setActivating(true);
    try {
      if (role === "BUYER") {
        await profilesApi.activateBuyer();
      } else {
        await profilesApi.activateTraveler();
      }
      await refreshUser();
      toast.success("Perfil activado");
      router.refresh();
    } catch {
      toast.error("No se pudo activar el perfil. Inténtalo de nuevo.");
    } finally {
      setActivating(false);
    }
  }

  return (
    <div className="mx-auto flex w-full max-w-md flex-col items-center gap-5 px-6 py-16 text-center sm:py-24">
      <div className="h-28 w-40">{copy.illustration}</div>
      <div className="space-y-2">
        <h2 className="display-sm text-ink">{copy.title}</h2>
        <p className="body-md text-body-text">{copy.body}</p>
      </div>
      <Button size="lg" onClick={activate} disabled={activating} className="max-sm:w-full">
        {activating ? "Activando…" : copy.cta}
      </Button>
    </div>
  );
}
