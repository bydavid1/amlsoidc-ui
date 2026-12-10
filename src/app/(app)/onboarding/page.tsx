"use client";

import { Check, Package, Plane, type LucideIcon } from "lucide-react";
import Image from "next/image";
import { useRouter, useSearchParams } from "next/navigation";
import { safeNextPath } from "@/lib/safe-redirect";
import { useEffect, useState, Suspense } from "react";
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
import {
  initialProfileSelection,
  onboardingRedirect,
  PROFILE_ORDER,
  type ProfileKind,
  profilesToActivate,
} from "@/features/profiles/onboarding";
import { cn } from "@/lib/utils";

const PROFILES: Record<
  ProfileKind,
  {
    title: string;
    description: string;
    icon: LucideIcon;
    image: string;
    imageClass: string;
    activatedToast: string;
  }
> = {
  BUYER: {
    title: "Comprador",
    description: "Crea pedidos de productos de tiendas de EE. UU. y sigue su entrega.",
    icon: Package,
    image: "/buyer.png",
    imageClass: "object-[70%_center]",
    activatedToast: "Perfil de comprador activado",
  },
  TRAVELER: {
    title: "Viajero",
    description: "Publica viajes, reclama encargos en tu ruta y recibe un pago por cada entrega.",
    icon: Plane,
    image: "/bringo-traveler.png",
    imageClass: "object-[30%_center]",
    activatedToast: "Perfil de viajero activado",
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
  checked,
  active,
  disabled,
  onToggle,
}: {
  kind: ProfileKind;
  checked: boolean;
  /** Perfil ya activo: marcado y sin poder desmarcarse. */
  active: boolean;
  disabled: boolean;
  onToggle: () => void;
}) {
  const profile = PROFILES[kind];
  const highlighted = checked || active;
  return (
    <label
      className={cn(
        "group relative flex flex-col overflow-hidden rounded-[24px] border bg-card transition-colors",
        highlighted ? "border-primary ring-1 ring-primary" : "border-hairline hover:border-muted-soft",
        "has-[input:focus-visible]:outline-2 has-[input:focus-visible]:outline-offset-2 has-[input:focus-visible]:outline-primary",
        active ? "cursor-default" : disabled ? "cursor-not-allowed opacity-60" : "cursor-pointer",
      )}
    >
      <input
        type="checkbox"
        name="perfiles"
        value={kind}
        checked={highlighted}
        disabled={active || disabled}
        onChange={onToggle}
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
          highlighted ? "bg-primary-soft" : "bg-card",
        )}
      >
        <IconTile
          icon={profile.icon}
          tone={highlighted ? "primary" : "neutral"}
          className={highlighted ? "bg-background" : undefined}
        />
        <div className="min-w-0 flex-1 space-y-1">
          <div className="flex flex-wrap items-center gap-2">
            <span className="title-md text-ink">{profile.title}</span>
            {active && <Badge variant="outline">Activo</Badge>}
          </div>
          <p className="body-sm text-body-text">{profile.description}</p>
        </div>
        {/* casilla cuadrada: selección múltiple */}
        <span
          aria-hidden
          className={cn(
            "mt-1 flex size-6 shrink-0 items-center justify-center rounded-[6px] border-2 transition-colors",
            highlighted ? "border-primary bg-primary text-primary-foreground" : "border-hairline bg-background",
          )}
        >
          {highlighted && <Check className="size-3.5" strokeWidth={3} />}
        </span>
      </div>
    </label>
  );
}

/**
 * Onboarding: activa uno o ambos perfiles. Un mismo usuario puede ser
 * comprador y viajero a la vez (decisión de dominio del backend).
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
  const { user, refreshUser } = useAuth();
  const router = useRouter();
  const searchParams = useSearchParams();
  // `next` saneado; vacío si no viene o no es una ruta interna.
  const next = safeNextPath(searchParams.get("next"), "") || null;
  const roles = user?.roles ?? [];
  const [selected, setSelected] = useState<ProfileKind[]>(() => initialProfileSelection(next, roles));
  const [busy, setBusy] = useState(false);

  const isActive = (kind: ProfileKind) => roles.includes(kind);
  const allActive = PROFILE_ORDER.every(isActive);
  const profileComplete = !!user?.hasCompleteProfile;

  // Con los dos perfiles activos no hay nada que elegir. Si se acaban de
  // activar aquí (`busy`), la redirección la hace «Continuar».
  useEffect(() => {
    if (user && profileComplete && allActive && !busy) {
      router.replace(onboardingRedirect({ next, roles: user.roles, selected: [] }));
    }
  }, [user, profileComplete, allActive, busy, next, router]);

  if (user && !profileComplete) {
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

  // Redirección en curso (efecto de arriba).
  if (allActive && !busy) return null;

  const pending = profilesToActivate(selected, roles);
  const hasSelection = pending.length > 0 || PROFILE_ORDER.some(isActive);

  function toggle(kind: ProfileKind) {
    setSelected((current) =>
      current.includes(kind) ? current.filter((k) => k !== kind) : [...current, kind],
    );
  }

  async function handleContinue() {
    setBusy(true);
    const activated: ProfileKind[] = [];
    let failed: ProfileKind | null = null;
    // En orden: si una activación falla, se conservan las anteriores.
    for (const kind of pending) {
      try {
        if (kind === "BUYER") {
          await profilesApi.activateBuyer();
        } else {
          await profilesApi.activateTraveler();
        }
        activated.push(kind);
      } catch {
        failed = kind;
        break;
      }
    }

    const fresh = activated.length > 0 ? await refreshUser() : user;

    if (failed) {
      setBusy(false);
      toast.error(
        failed === "BUYER"
          ? "No se pudo activar el perfil de comprador. Inténtalo de nuevo."
          : "No se pudo activar el perfil de viajero. Inténtalo de nuevo.",
      );
      return;
    }

    if (activated.length === 2) {
      toast.success("Perfiles de comprador y viajero activados");
    } else if (activated.length === 1) {
      toast.success(PROFILES[activated[0]!].activatedToast);
    }

    const finalRoles = fresh?.roles ?? [...roles, ...activated];
    router.replace(onboardingRedirect({ next, roles: finalRoles, selected }));
  }

  return (
    <PageContainer size="medium">
      <OnboardingSteps current={1} />
      <PageHeader
        title="Seleccionar perfiles"
        description="Una cuenta puede tener los perfiles de comprador y de viajero."
      />

      <fieldset className="grid gap-5 md:grid-cols-2">
        <legend className="sr-only">Perfiles</legend>
        {PROFILE_ORDER.map((kind) => (
          <ProfileOption
            key={kind}
            kind={kind}
            checked={selected.includes(kind)}
            active={isActive(kind)}
            disabled={busy}
            onToggle={() => toggle(kind)}
          />
        ))}
      </fieldset>

      <FormActions>
        <Button size="lg" disabled={!hasSelection || busy} onClick={handleContinue}>
          {busy ? "Activando…" : "Continuar"}
        </Button>
      </FormActions>
    </PageContainer>
  );
}
