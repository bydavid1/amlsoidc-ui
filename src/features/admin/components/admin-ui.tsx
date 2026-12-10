import type { LucideIcon } from "lucide-react";
import { IconTile } from "@/components/feedback/icon-tile";
import { Badge } from "@/components/ui/badge";
import { kycStatusLabel, kycStatusToneClass } from "@/features/admin/kyc-format";
import { cn } from "@/lib/utils";
import { flowStepLabel, flowStepTextClass, roleLabel } from "./admin-format";

/**
 * Piezas de presentación compartidas por las pantallas de la consola de
 * operación. Sin datos ni lógica: solo estructura y estilo.
 */

/** Bloque de una ficha de detalle: card con icono, título y acciones opcionales. */
export function SectionCard({
  title,
  icon,
  description,
  actions,
  className,
  children,
}: {
  title: string;
  icon?: LucideIcon;
  description?: string;
  actions?: React.ReactNode;
  className?: string;
  children: React.ReactNode;
}) {
  return (
    <section className={cn("rounded-[24px] border border-hairline bg-card p-5 sm:p-6", className)}>
      <div className="mb-4 flex flex-wrap items-start justify-between gap-3">
        <div className="flex min-w-0 items-start gap-3">
          {icon && <IconTile icon={icon} size="sm" />}
          <div className="min-w-0 space-y-0.5 pt-1.5">
            <h2 className="title-md text-ink">{title}</h2>
            {description && <p className="body-sm text-body-text">{description}</p>}
          </div>
        </div>
        {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
      </div>
      {children}
    </section>
  );
}

/** Cola dentro de una página con varias: título con icono y recuento, y su contenido debajo. */
export function QueueSection({
  title,
  icon,
  count,
  actions,
  children,
}: {
  title: string;
  icon: LucideIcon;
  /** Recuento de lo cargado; texto como «50+» si quedan páginas. */
  count?: number | string;
  actions?: React.ReactNode;
  children: React.ReactNode;
}) {
  return (
    <section className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <IconTile icon={icon} size="sm" />
          <h2 className="title-md text-ink">{title}</h2>
          {count !== undefined && (
            <Badge variant="secondary" className="number-display text-xs">
              {count}
            </Badge>
          )}
        </div>
        {actions}
      </div>
      {children}
    </section>
  );
}

/** Contenedor de una `Table`: card con hairline; la tabla desplaza en horizontal dentro. */
export function TableCard({ className, children }: { className?: string; children: React.ReactNode }) {
  return (
    <div className={cn("min-w-0 overflow-hidden rounded-[24px] border border-hairline bg-card", className)}>
      {children}
    </div>
  );
}

/** Estado con punto y texto sobre pill gris (mismo patrón que `OrderStatusBadge`). */
export function StatusPill({ label, toneClass }: { label: string; toneClass: string }) {
  return (
    <span
      className={cn(
        "inline-flex h-7 w-fit shrink-0 items-center gap-1.5 rounded-full bg-surface-strong px-3 text-xs font-medium whitespace-nowrap",
        toneClass,
      )}
    >
      <span aria-hidden className="size-1.5 rounded-full bg-current" />
      {label}
    </span>
  );
}

/** Paso del pedido en la consola (`flowStep`), incluidos los pasos que solo calcula la API de admin. */
export function FlowStepBadge({ step }: { step: string }) {
  return <StatusPill label={flowStepLabel(step)} toneClass={flowStepTextClass(step)} />;
}

export function KycStatusBadge({ status }: { status: string }) {
  return <StatusPill label={kycStatusLabel(status)} toneClass={kycStatusToneClass(status)} />;
}

export function UserStatusBadge({ status }: { status: "ACTIVE" | "SUSPENDED" }) {
  return status === "ACTIVE" ? (
    <StatusPill label="Activo" toneClass="text-semantic-up" />
  ) : (
    <StatusPill label="Suspendido" toneClass="text-semantic-down" />
  );
}

/** Roles como chips neutros; «Sin roles» si la lista está vacía. */
export function RoleBadges({ roles, className }: { roles: string[]; className?: string }) {
  if (roles.length === 0) return <span className="body-sm text-body-text">Sin roles</span>;
  return (
    <span className={cn("flex flex-wrap gap-1.5", className)}>
      {roles.map((role) => (
        <Badge key={role} variant="secondary">
          {roleLabel(role)}
        </Badge>
      ))}
    </span>
  );
}

/** Inicial sobre círculo tintado: identifica a la persona en filas y cabeceras. */
export function PersonAvatar({ name, className }: { name: string; className?: string }) {
  const initial = name.trim().charAt(0).toUpperCase() || "?";
  return (
    <span
      aria-hidden
      className={cn(
        "inline-flex size-9 shrink-0 items-center justify-center rounded-full bg-primary-soft text-sm font-semibold text-primary",
        className,
      )}
    >
      {initial}
    </span>
  );
}
