"use client";

import { useQueryClient } from "@tanstack/react-query";
import { Star } from "lucide-react";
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
import { cn } from "@/lib/utils";

const SCORES = [1, 2, 3, 4, 5] as const;

/**
 * Calificación del comprador tras DELIVERED (no hay calificación mutua).
 * La API cierra el pedido a COMPLETED y lo indica con `completed`.
 */
export function RatingDialog({
  orderId,
  title = "Calificar pedido",
  trigger,
}: {
  orderId: string;
  title?: string;
  trigger: React.ReactNode;
}) {
  const queryClient = useQueryClient();
  const commentId = useId();
  const scoreLabelId = useId();
  const [open, setOpen] = useState(false);
  const [score, setScore] = useState(0);
  const [hovered, setHovered] = useState(0);
  const [comment, setComment] = useState("");
  const [submitting, setSubmitting] = useState(false);

  async function submit() {
    if (score < 1) {
      toast.error("Selecciona de 1 a 5 estrellas.");
      return;
    }
    setSubmitting(true);
    try {
      const result = await ordersApi.rate(orderId, score, comment.trim() || undefined);
      toast.success(
        result.completed
          ? "Calificación registrada. Pedido completado."
          : "Calificación registrada.",
      );
      setOpen(false);
      void queryClient.invalidateQueries({ queryKey: ["orders"] });
      void queryClient.invalidateQueries({ queryKey: ["assignments"] });
    } catch (error) {
      if (error instanceof ApiError) {
        if (error.code === "ALREADY_RATED") {
          toast.info("Ya calificaste este pedido.");
          setOpen(false);
          return;
        }
        if (error.code === "ORDER_NOT_RATEABLE") {
          toast.error("Este pedido aún no se puede calificar.");
          return;
        }
      }
      toast.error("No se pudo registrar la calificación. Inténtalo de nuevo.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>{trigger}</DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{title}</DialogTitle>
          <DialogDescription>La calificación se suma a la reputación del viajero.</DialogDescription>
        </DialogHeader>

        <div className="grid gap-2">
          <p id={scoreLabelId} className="text-sm font-medium text-ink">
            Calificación
          </p>
          <div className="flex items-center gap-3">
            <div role="group" aria-labelledby={scoreLabelId} className="-ml-1.5 flex">
              {SCORES.map((value) => (
                <button
                  key={value}
                  type="button"
                  aria-label={value === 1 ? "1 estrella" : `${value} estrellas`}
                  aria-pressed={score === value}
                  onMouseEnter={() => setHovered(value)}
                  onMouseLeave={() => setHovered(0)}
                  onClick={() => setScore(value)}
                  className="flex size-11 items-center justify-center rounded-full outline-none transition-colors hover:bg-surface-strong focus-visible:ring-4 focus-visible:ring-primary/20"
                >
                  <Star
                    aria-hidden
                    className={cn(
                      "size-8",
                      (hovered || score) >= value
                        ? "fill-accent-yellow text-accent-yellow"
                        : "text-hairline",
                    )}
                  />
                </button>
              ))}
            </div>
            <span className="caption text-body-text tabular-nums" aria-live="polite">
              {score > 0 ? `${score} de 5` : ""}
            </span>
          </div>
        </div>

        <div className="grid gap-2">
          <Label htmlFor={commentId}>
            Comentario <span className="font-normal text-body-text">(opcional)</span>
          </Label>
          <Textarea
            id={commentId}
            maxLength={1000}
            value={comment}
            onChange={(e) => setComment(e.target.value)}
          />
        </div>

        <DialogFooter>
          <DialogClose asChild>
            <Button variant="outline" disabled={submitting}>
              Cancelar
            </Button>
          </DialogClose>
          <Button onClick={submit} disabled={submitting}>
            {submitting ? "Enviando…" : "Enviar calificación"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
