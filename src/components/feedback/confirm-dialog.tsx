"use client";

import { useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { cn } from "@/lib/utils";

export interface ConfirmDetail {
  label: string;
  value: React.ReactNode;
}

/**
 * Confirmación de una acción con consecuencias (dinero, cambios irreversibles).
 * Genérico, sin conocimiento del dominio.
 *
 * - `details`: pares etiqueta/valor de lo que se va a confirmar (persona,
 *   importe…). Las cifras deben llegar ya con `number-display`.
 * - `children`: contenido adicional bajo los detalles (un enlace, un campo
 *   opcional).
 * - `confirmLabel` repite el verbo del disparador («Marcar como pagado»).
 * - El foco inicial va a «Cancelar»: un Enter accidental no confirma.
 * - Mientras `pending`, no se puede cerrar ni volver a confirmar.
 *
 * Abierto controlado (`open` + `onOpenChange`) o no controlado (con `trigger`).
 * `onConfirm` recibe `close` para cerrar al terminar con éxito.
 */
export function ConfirmDialog({
  trigger,
  open: openProp,
  onOpenChange,
  title,
  description,
  details,
  children,
  confirmLabel,
  pendingLabel,
  cancelLabel = "Cancelar",
  destructive = false,
  pending = false,
  confirmDisabled = false,
  onConfirm,
  className,
}: {
  trigger?: React.ReactNode;
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
  title: string;
  description?: React.ReactNode;
  details?: ConfirmDetail[];
  children?: React.ReactNode;
  confirmLabel: string;
  pendingLabel?: string;
  cancelLabel?: string;
  destructive?: boolean;
  pending?: boolean;
  confirmDisabled?: boolean;
  onConfirm: (close: () => void) => void;
  className?: string;
}) {
  const [internalOpen, setInternalOpen] = useState(false);
  const open = openProp ?? internalOpen;
  const cancelRef = useRef<HTMLButtonElement>(null);

  const setOpen = (next: boolean) => {
    if (!next && pending) return;
    if (openProp === undefined) setInternalOpen(next);
    onOpenChange?.(next);
  };
  const close = () => {
    if (openProp === undefined) setInternalOpen(false);
    onOpenChange?.(false);
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      {trigger && <DialogTrigger asChild>{trigger}</DialogTrigger>}
      <DialogContent
        className={cn("sm:max-w-md", className)}
        showCloseButton={!pending}
        onOpenAutoFocus={(event) => {
          event.preventDefault();
          cancelRef.current?.focus();
        }}
      >
        <DialogHeader>
          <DialogTitle>{title}</DialogTitle>
          {description ? (
            <DialogDescription>{description}</DialogDescription>
          ) : (
            <DialogDescription className="sr-only">{title}</DialogDescription>
          )}
        </DialogHeader>

        {details && details.length > 0 && (
          <dl className="divide-y divide-hairline-soft rounded-[16px] border border-hairline bg-surface-soft px-4">
            {details.map((detail) => (
              <div key={detail.label} className="flex items-baseline justify-between gap-4 py-3">
                <dt className="body-sm shrink-0 text-body-text">{detail.label}</dt>
                <dd className="body-sm min-w-0 text-right break-words text-ink">{detail.value}</dd>
              </div>
            ))}
          </dl>
        )}

        {children}

        <DialogFooter>
          <Button ref={cancelRef} variant="outline" disabled={pending} onClick={() => setOpen(false)}>
            {cancelLabel}
          </Button>
          <Button
            variant={destructive ? "destructive" : "default"}
            disabled={pending || confirmDisabled}
            aria-busy={pending || undefined}
            onClick={() => onConfirm(close)}
          >
            {pending ? (pendingLabel ?? confirmLabel) : confirmLabel}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
