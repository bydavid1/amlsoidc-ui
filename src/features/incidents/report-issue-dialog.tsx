"use client";

import { useQueryClient } from "@tanstack/react-query";
import { useId, useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { ordersApi } from "@/features/orders/api";
import { ApiError } from "@/lib/api/types";

const MIN_LENGTH = 10;
const MAX_LENGTH = 2000;

/** Abre una disputa: el pedido pasa a DISPUTED y lo revisa el equipo de Bringo. */
export function ReportIssueDialog({
  orderId,
  trigger,
}: {
  orderId: string;
  trigger: React.ReactNode;
}) {
  const queryClient = useQueryClient();
  const fieldId = useId();
  const [open, setOpen] = useState(false);
  const [reason, setReason] = useState("");
  const [submitting, setSubmitting] = useState(false);

  async function submit() {
    if (reason.trim().length < MIN_LENGTH) {
      toast.error(`La descripción requiere al menos ${MIN_LENGTH} caracteres.`);
      return;
    }
    setSubmitting(true);
    try {
      await ordersApi.reportIssue(orderId, reason.trim());
      toast.success("Reporte enviado. Pedido en disputa hasta la resolución de Operaciones.");
      setOpen(false);
      void queryClient.invalidateQueries({ queryKey: ["orders"] });
      void queryClient.invalidateQueries({ queryKey: ["assignments"] });
    } catch (error) {
      if (error instanceof ApiError && error.code === "DISPUTE_ALREADY_OPEN") {
        toast.info("Este pedido ya tiene una disputa abierta.");
        setOpen(false);
        return;
      }
      if (error instanceof ApiError && error.status === 409) {
        toast.error("El pedido no admite disputas en su estado actual.");
        return;
      }
      toast.error("No se pudo enviar el reporte. Inténtalo de nuevo.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>{trigger}</DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Reportar un problema</DialogTitle>
          <DialogDescription>
            El pedido queda en disputa hasta que Operaciones lo resuelva.
          </DialogDescription>
        </DialogHeader>
        <div className="grid gap-2">
          <Label htmlFor={fieldId}>Descripción del problema</Label>
          <Textarea
            id={fieldId}
            aria-describedby={`${fieldId}-hint`}
            placeholder="Ejemplo: el producto llegó dañado."
            maxLength={MAX_LENGTH}
            value={reason}
            onChange={(e) => setReason(e.target.value)}
          />
          <p id={`${fieldId}-hint`} className="flex justify-between gap-3 caption text-muted-foreground">
            <span>Mínimo {MIN_LENGTH} caracteres.</span>
            <span className="tabular-nums">
              {reason.length}/{MAX_LENGTH}
            </span>
          </p>
        </div>
        <DialogFooter>
          <DialogClose asChild>
            <Button variant="outline" disabled={submitting}>
              Cancelar
            </Button>
          </DialogClose>
          <Button variant="destructive" onClick={submit} disabled={submitting}>
            {submitting ? "Enviando…" : "Enviar reporte"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
