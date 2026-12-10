import { cn } from "@/lib/utils";
import { statusLabel, statusTextClass } from "./order-status";

/**
 * Estado del pedido: punto y texto con el color semántico sobre pill gris
 * (el semántico va solo en texto y punto, nunca de fondo).
 */
export function OrderStatusBadge({ status, className }: { status: string; className?: string }) {
  return (
    <span
      className={cn(
        "inline-flex h-7 w-fit shrink-0 items-center gap-1.5 rounded-full bg-surface-strong px-3 text-xs font-medium whitespace-nowrap",
        statusTextClass(status),
        className,
      )}
    >
      <span aria-hidden className="size-1.5 rounded-full bg-current" />
      {statusLabel(status)}
    </span>
  );
}
