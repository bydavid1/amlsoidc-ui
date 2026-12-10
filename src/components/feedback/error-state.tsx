"use client";

import { RotateCw, TriangleAlert } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { IconTile } from "./icon-tile";

/** Error al cargar datos: mensaje concreto y reintento. */
export function ErrorState({
  title = "No se pudo cargar la información",
  description = "Verifica la conexión e inténtalo de nuevo.",
  onRetry,
  className,
}: {
  title?: string;
  description?: string;
  onRetry?: () => void;
  className?: string;
}) {
  return (
    <div
      role="alert"
      className={cn(
        "flex flex-col items-center gap-4 rounded-[24px] border border-hairline bg-surface-soft px-6 py-10 text-center",
        className,
      )}
    >
      <IconTile icon={TriangleAlert} tone="danger" size="lg" />
      <div className="max-w-sm space-y-1.5">
        <h3 className="title-md text-ink">{title}</h3>
        <p className="body-sm text-body-text">{description}</p>
      </div>
      {onRetry && (
        <Button variant="outline" onClick={onRetry}>
          <RotateCw aria-hidden /> Reintentar
        </Button>
      )}
    </div>
  );
}
