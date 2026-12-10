import type { LucideIcon } from "lucide-react";
import Link from "next/link";
import { IconTile, type IconTileTone } from "@/components/feedback/icon-tile";
import { cn } from "@/lib/utils";

/** Métrica de panel: icono, etiqueta, valor en cifras mono y nota opcional. */
export function StatCard({
  label,
  value,
  icon,
  tone = "primary",
  hint,
  href,
  className,
}: {
  label: string;
  value: React.ReactNode;
  icon?: LucideIcon;
  tone?: IconTileTone;
  hint?: React.ReactNode;
  href?: string;
  className?: string;
}) {
  const content = (
    <>
      <div className="flex items-start justify-between gap-3">
        <p className="body-sm font-medium text-body-text">{label}</p>
        {icon && <IconTile icon={icon} size="sm" tone={tone} />}
      </div>
      <p className="number-display text-2xl text-ink">{value}</p>
      {hint && <p className="caption text-muted-foreground">{hint}</p>}
    </>
  );
  const cardClass = cn("flex flex-col gap-2 rounded-[24px] border border-hairline bg-card p-5", className);
  return href ? (
    <Link href={href} className={cn(cardClass, "transition-colors hover:border-muted-soft hover:bg-surface-soft")}>
      {content}
    </Link>
  ) : (
    <div className={cardClass}>{content}</div>
  );
}
