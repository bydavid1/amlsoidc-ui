import { cn } from "@/lib/utils";
import { Trip, TRIP_STATUS_UI } from "../schemas";

/** Estado del viaje con el mismo formato que `OrderStatusBadge`: punto y texto sobre pill gris. */
export function TripStatusBadge({ status, className }: { status: Trip["status"]; className?: string }) {
  const ui = TRIP_STATUS_UI[status];
  return (
    <span
      className={cn(
        "inline-flex h-7 w-fit shrink-0 items-center gap-1.5 rounded-full bg-surface-strong px-3 text-xs font-medium whitespace-nowrap",
        ui.className,
        className,
      )}
    >
      <span aria-hidden className="size-1.5 rounded-full bg-current" />
      {ui.label}
    </span>
  );
}
