"use client";

import { RotateCw, TriangleAlert } from "lucide-react";
import { Button } from "@/components/ui/button";
import { ApiError } from "@/lib/api/types";
import { cn } from "@/lib/utils";
import { IconTile } from "./icon-tile";

/**
 * Error al cargar datos: mensaje concreto y reintento. Si se pasa `error` y es
 * un `ApiError` con `requestId`, muestra la referencia para que soporte pueda
 * localizar la petición en los logs de la API.
 */
export function ErrorState({
  title = "No se pudo cargar la información",
  description = "Verifica la conexión e inténtalo de nuevo.",
  onRetry,
  error,
  className,
}: {
  title?: string;
  description?: string;
  onRetry?: () => void;
  error?: unknown;
  className?: string;
}) {
  const requestId = error instanceof ApiError ? error.requestId : undefined;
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
        {requestId && (
          <p className="caption text-muted-foreground">
            Referencia: <span className="font-mono select-all">{requestId}</span>
          </p>
        )}
      </div>
      {onRetry && (
        <Button variant="outline" onClick={onRetry}>
          <RotateCw aria-hidden /> Reintentar
        </Button>
      )}
    </div>
  );
}
