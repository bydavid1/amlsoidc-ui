import type { LucideIcon } from "lucide-react";
import { IconTile } from "@/components/feedback/icon-tile";
import { cn } from "@/lib/utils";

/**
 * Bloque de formulario con título y rejilla responsive: una columna en móvil,
 * dos desde `sm`. Un campo que debe ocupar la fila completa lleva `sm:col-span-2`.
 */
export function FormSection({
  title,
  description,
  icon,
  className,
  children,
}: {
  title: string;
  description?: string;
  icon?: LucideIcon;
  className?: string;
  children: React.ReactNode;
}) {
  return (
    <section className={cn("rounded-[24px] border border-hairline bg-card p-5 sm:p-6", className)}>
      <div className={cn("mb-6 flex gap-3", description ? "items-start" : "items-center")}>
        {icon && <IconTile icon={icon} size="sm" />}
        <div className="min-w-0 space-y-1">
          <h2 className="title-md text-ink">{title}</h2>
          {description && <p className="body-sm text-body-text">{description}</p>}
        </div>
      </div>
      {/* min-w-0: un Select con texto largo no debe ensanchar la columna en móvil */}
      <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 [&>*]:min-w-0">{children}</div>
    </section>
  );
}

/**
 * Pie de acciones de un formulario. En móvil los botones ocupan el ancho y la
 * acción principal queda arriba; desde `sm` se alinean a la derecha.
 */
export function FormActions({ className, children }: { className?: string; children: React.ReactNode }) {
  return (
    <div
      className={cn(
        "flex flex-col-reverse gap-3 sm:flex-row sm:items-center sm:justify-end max-sm:[&>*]:w-full",
        className,
      )}
    >
      {children}
    </div>
  );
}
