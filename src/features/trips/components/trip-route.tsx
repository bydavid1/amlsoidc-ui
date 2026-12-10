import { ArrowRight } from "lucide-react";
import { cn } from "@/lib/utils";

/** Ruta del viaje: país de origen y de destino con una flecha como icono (no como texto). */
export function TripRoute({
  origin,
  destination,
  className,
}: {
  origin?: string;
  destination?: string;
  className?: string;
}) {
  return (
    <span className={cn("inline-flex flex-wrap items-center gap-x-1.5 whitespace-normal", className)}>
      <span>{origin ?? "Origen"}</span>
      <ArrowRight aria-hidden className="size-4 shrink-0 text-muted-soft" />
      <span className="sr-only">a</span>
      <span>{destination ?? "Destino"}</span>
    </span>
  );
}
