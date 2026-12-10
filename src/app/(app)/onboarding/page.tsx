"use client";

import { Check, Package, Plane, type LucideIcon } from "lucide-react";
import Image from "next/image";
import { useRouter, useSearchParams } from "next/navigation";
import { safeNextPath } from "@/lib/safe-redirect";
import { useState, Suspense } from "react";
import { toast } from "sonner";
import { IconTile } from "@/components/feedback/icon-tile";
import { FormActions } from "@/components/layout/form-section";
import { PageContainer } from "@/components/layout/page-container";
import { PageHeader } from "@/components/layout/page-header";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/features/auth/auth-provider";
import { ProfileForm } from "@/features/auth/components/profile-form";
import { profilesApi } from "@/features/profiles/api";
import { cn } from "@/lib/utils";

type ProfileKind = "BUYER" | "TRAVELER";

const PROFILES: Record<
  ProfileKind,
  {
    title: string;
    description: string;
    icon: LucideIcon;
    image: string;
    imageClass: string;
    activateLabel: string;
    openLabel: string;
    href: string;
  }
> = {
  BUYER: {
    title: "Comprador",
    description: "Crea pedidos de productos de tiendas de EE. UU. y sigue su entrega.",
    icon: Package,
    image: "/buyer.png",
    imageClass: "object-[70%_center]",
    activateLabel: "Activar perfil de comprador",
    openLabel: "Ir a mis pedidos",
    href: "/comprar",
  },
  TRAVELER: {
    title: "Viajero",
    description: "Publica viajes, reclama pedidos en tu ruta y recibe un pago por cada entrega.",
    icon: Plane,
    image: "/bringo-traveler.png",
    imageClass: "object-[30%_center]",
    activateLabel: "Activar perfil de viajero",
    openLabel: "Ir a mis viajes",
    href: "/viajar",
  },
};

const STEPS = ["Datos básicos", "Perfil"] as const;

function OnboardingSteps({ current }: { current: 0 | 1 }) {
  return (
    <ol aria-label="Pasos" className="flex items-center gap-3">
      {STEPS.map((label, index) => {
        const done = index < current;
        const active = index === current;
        return (
          <li key={label} className="flex items-center gap-3" aria-current={active ? "step" : undefined}>
            {index > 0 && <span aria-hidden className="h-px w-6 bg-hairline sm:w-10" />}
            <span
              className={cn(
                "flex size-7 shrink-0 items-center justify-center rounded-full text-xs font-semibold",
                done || active ? "bg-primary text-primary-foreground" : "bg-surface-strong text-body-text",
              )}
            >
              {done ? <Check aria-hidden className="size-4" /> : index + 1}
            </span>
            <span className={cn("body-sm font-medium", active ? "text-ink" : "text-body-text")}>
              {label}
              {done && <span className="sr-only"> (completado)</span>}
            </span>
          </li>
        );
      })}
    </ol>
  );
}

function ProfileOption({
  kind,
  selected,
  active,
  disabled,
  onSelect,
}: {
  kind: ProfileKind;
  selected: boolean;
  active: boolean;
  disabled: boolean;
  onSelect: () => void;
}) {
  const profile = PROFILES[kind];
  return (
    <label
      className={cn(
        "group relative flex cursor-pointer flex-col overflow-hidden rounded-[24px] border bg-card transition-colors",
        selected ? "border-primary ring-1 ring-primary" : "border-hairline hover:border-muted-soft",
        "has-[input:focus-visible]:outline-2 has-[input:focus-visible]:outline-offset-2 has-[input:focus-visible]:outline-primary",
        disabled && "cursor-not-allowed opacity-60",
      )}
    >
      <input
        type="radio"
        name="perfil"
        value={kind}
        checked={selected}
        disabled={disabled}
        onChange={onSelect}
        className="sr-only"
      />
      <div className="relative aspect-[16/9] w-full bg-surface-soft">
        <Image
          src={profile.image}
          alt=""
          fill
          priority
          sizes="(min-width: 768px) 460px, 100vw"
          className={cn("object-cover", profile.imageClass)}
        />
      </div>
      <div
        className={cn(
          "flex flex-1 items-start gap-4 p-5 transition-colors sm:p-6",
          selected ? "bg-primary-soft" : "bg-card",
        )}
      >
        <IconTile
          icon={profile.icon}
          tone={selected ? "primary" : "neutral"}
          className={selected ? "bg-background" : undefined}
        />
        <div className="min-w-0 flex-1 space-y-1">
          <div className="flex flex-wrap items-center gap-2">
            <span className="title-md text-ink">{profile.title}</span>
            {active && <Badge variant="outline">Activo</Badge>}
          </div>
          <p className="body-sm text-body-text">{profile.description}</p>
        </div>
        <span
          aria-hidden
          className={cn(
            "mt-1 flex size-6 shrink-0 items-center justify-center rounded-full border-2 transition-colors",
            selected ? "border-primary bg-primary text-primary-foreground" : "border-hairline bg-background",
          )}
        >
          {selected && <Check className="size-3.5" strokeWidth={3} />}
        </span>
      </div>
    </label>
  );
}

/**
 * Onboarding: activa uno o ambos perfiles. Un mismo usuario puede ser
 * Buyer y Traveler a la vez (decisión de dominio del backend).
 */
export default function OnboardingPage() {
  // useSearchParams exige un límite de Suspense para el prerender de Next.
  return (
    <Suspense>
      <OnboardingContent />
    </Suspense>
  );
}

function OnboardingContent() {
  const { user, hasRole, refreshUser } = useAuth();
  const router = useRouter();
  const searchParams = useSearchParams();
  const nextPath = safeNextPath(searchParams.get("next"), "/comprar");
  const [busy, setBusy] = useState<ProfileKind | null>(null);
  const [selected, setSelected] = useState<ProfileKind | null>(null);

  if (user && !user.hasCompleteProfile) {
    return (
      <PageContainer size="narrow">
        <OnboardingSteps current={0} />
        <PageHeader
          title="Completar perfil"
          description="Nombre y teléfono para coordinar pedidos y entregas."
        />
        <ProfileForm submitLabel="Guardar y continuar" />
      </PageContainer>
    );
  }

  async function activate(kind: ProfileKind) {
    setBusy(kind);
    try {
      if (kind === "BUYER") {
        await profilesApi.activateBuyer();
      } else {
        await profilesApi.activateTraveler();
      }
      await refreshUser();
      toast.success(kind === "BUYER" ? "Perfil de comprador activo" : "Perfil de viajero activo");
      router.push(kind === "BUYER" ? "/comprar" : "/viajar");
    } catch {
      toast.error("No se pudo activar el perfil. Inténtalo de nuevo.");
    } finally {
      setBusy(null);
    }
  }

  const selectedProfile = selected ? PROFILES[selected] : null;
  const selectedIsActive = selected ? hasRole(selected) : false;

  return (
    <PageContainer size="medium">
      <OnboardingSteps current={1} />
      <PageHeader
        title="Seleccionar perfil"
        description="Puedes activar los dos perfiles con la misma cuenta."
      />

      <fieldset className="grid gap-5 md:grid-cols-2">
        <legend className="sr-only">Perfil</legend>
        {(Object.keys(PROFILES) as ProfileKind[]).map((kind) => (
          <ProfileOption
            key={kind}
            kind={kind}
            selected={selected === kind}
            active={hasRole(kind)}
            disabled={busy !== null}
            onSelect={() => setSelected(kind)}
          />
        ))}
      </fieldset>

      <FormActions>
        <Button variant="ghost" onClick={() => router.push(nextPath)}>
          Omitir
        </Button>
        {selected && selectedProfile && selectedIsActive ? (
          <Button size="lg" onClick={() => router.push(selectedProfile.href)}>
            {selectedProfile.openLabel}
          </Button>
        ) : (
          <Button
            size="lg"
            disabled={!selected || busy !== null}
            onClick={() => selected && activate(selected)}
          >
            {busy ? "Activando…" : (selectedProfile?.activateLabel ?? "Activar perfil")}
          </Button>
        )}
      </FormActions>
    </PageContainer>
  );
}
