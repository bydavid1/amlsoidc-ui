"use client";

import { Ban, Lock } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

type DialogProps = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onConfirm: () => void;
  pending: boolean;
};

/** Cerrar ≠ cancelar: el viaje deja de admitir encargos nuevos y los reclamados continúan. */
export function CloseTripDialog({ open, onOpenChange, onConfirm, pending }: DialogProps) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Cerrar viaje</DialogTitle>
          <DialogDescription>
            El viaje deja de admitir encargos nuevos. Los encargos reclamados continúan su curso.
          </DialogDescription>
        </DialogHeader>
        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)} disabled={pending}>
            Volver
          </Button>
          <Button onClick={onConfirm} disabled={pending}>
            <Lock aria-hidden /> {pending ? "Cerrando…" : "Cerrar viaje"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

/**
 * Cancelar libera los encargos reclamados: vuelven a estar disponibles o pasan
 * a disputa si ya se compraron (lo decide la API).
 */
export function CancelTripDialog({
  open,
  onOpenChange,
  onConfirm,
  pending,
  claimedCount,
  claimedCountPartial = false,
}: DialogProps & {
  claimedCount: number;
  /** El conteo sale de las páginas cargadas de `/assignments` y quedan más: se muestra como mínimo. */
  claimedCountPartial?: boolean;
}) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Cancelar viaje</DialogTitle>
          <DialogDescription>
            Los encargos reclamados en este viaje vuelven a estar disponibles para otros viajeros, o
            pasan a disputa si ya se compraron.
          </DialogDescription>
        </DialogHeader>
        {claimedCount > 0 && (
          <p className="body-sm text-ink">
            Encargos reclamados:{" "}
            <span className="font-semibold">
              {claimedCount}
              {claimedCountPartial && "+"}
            </span>
          </p>
        )}
        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)} disabled={pending}>
            Volver
          </Button>
          <Button variant="destructive" onClick={onConfirm} disabled={pending}>
            <Ban aria-hidden /> {pending ? "Cancelando…" : "Cancelar viaje"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
