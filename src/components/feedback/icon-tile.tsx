import type { LucideIcon } from "lucide-react";
import { cn } from "@/lib/utils";

const SIZES = {
  sm: "size-9 rounded-[10px] [&_svg]:size-[18px]",
  md: "size-11 rounded-[12px] [&_svg]:size-5",
  lg: "size-14 rounded-[16px] [&_svg]:size-6",
} as const;

/** Los semánticos tiñen solo el icono; el fondo sigue siendo neutro. */
const TONES = {
  primary: "bg-primary-soft text-primary",
  neutral: "bg-surface-strong text-ink",
  dark: "bg-surface-dark text-on-dark",
  success: "bg-surface-strong text-semantic-up",
  danger: "bg-surface-strong text-semantic-down",
  warning: "bg-surface-strong text-accent-yellow",
} as const;

export type IconTileTone = keyof typeof TONES;

/** Icono sobre un cuadrado redondeado: encabeza filas, secciones y métricas. */
export function IconTile({
  icon: Icon,
  size = "md",
  tone = "primary",
  className,
}: {
  icon: LucideIcon;
  size?: keyof typeof SIZES;
  tone?: IconTileTone;
  className?: string;
}) {
  return (
    <span
      aria-hidden
      className={cn("inline-flex shrink-0 items-center justify-center", SIZES[size], TONES[tone], className)}
    >
      <Icon />
    </span>
  );
}
