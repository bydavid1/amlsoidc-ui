import { Check } from "lucide-react";
import { Fragment } from "react";
import { IdentityIllustration } from "@/components/illustrations/spot";
import { cn } from "@/lib/utils";
import type { MyKycCase } from "../api";

type KycStatus = MyKycCase["status"] | "NONE";
type StepState = "done" | "current" | "pending";

const STATUS_LABEL: Record<KycStatus, string> = {
  NONE: "Pendiente de envío",
  SUBMITTED: "Enviada",
  IN_REVIEW: "En revisión",
  APPROVED: "Aprobada",
  RETRY_REQUESTED: "Reenvío solicitado",
  REJECTED: "Rechazada",
};

const STEPS = ["Envío", "Revisión", "Resultado"] as const;

/** Posición de cada paso según el estado del expediente (solo presentación). */
function stepStates(status: KycStatus): StepState[] {
  switch (status) {
    case "SUBMITTED":
    case "IN_REVIEW":
      return ["done", "current", "pending"];
    case "APPROVED":
      return ["done", "done", "done"];
    default:
      // sin expediente, reenvío solicitado o rechazada: toca enviar
      return ["current", "pending", "pending"];
  }
}

/** Estado de la verificación con ilustración y los tres pasos del proceso. */
export function KycStatusCard({ status }: { status: KycStatus }) {
  const states = stepStates(status);
  return (
    <section
      aria-labelledby="kyc-estado"
      className="flex flex-col items-center gap-5 rounded-[24px] border border-hairline bg-card p-5 sm:flex-row sm:gap-8 sm:p-6"
    >
      <div className="h-24 w-32 shrink-0">
        <IdentityIllustration />
      </div>
      <div className="w-full min-w-0 flex-1 space-y-5">
        <div className="space-y-0.5 text-center sm:text-left">
          <p className="caption text-body-text">Estado</p>
          <h2 id="kyc-estado" className="title-md text-ink">
            {STATUS_LABEL[status]}
          </h2>
        </div>
        <ol aria-label="Pasos de la verificación" className="flex items-start gap-2">
          {STEPS.map((label, i) => {
            const state = states[i];
            return (
              <Fragment key={label}>
                {i > 0 && (
                  <li
                    aria-hidden
                    className={cn(
                      "mt-3.5 h-px min-w-4 flex-1",
                      state === "pending" ? "bg-hairline" : "bg-primary",
                    )}
                  />
                )}
                <li
                  aria-current={state === "current" ? "step" : undefined}
                  className="flex shrink-0 flex-col items-center gap-1.5 sm:flex-row sm:gap-2"
                >
                  <span
                    aria-hidden
                    className={cn(
                      "flex size-7 items-center justify-center rounded-full text-xs font-semibold",
                      state === "done" && "bg-primary text-primary-foreground",
                      state === "current" && "border-2 border-primary bg-background text-primary",
                      state === "pending" && "bg-surface-strong text-body-text",
                    )}
                  >
                    {state === "done" ? <Check className="size-4" /> : i + 1}
                  </span>
                  <span
                    className={cn(
                      "caption",
                      state === "current" ? "font-medium text-ink" : state === "done" ? "text-body-text" : "text-muted-soft",
                    )}
                  >
                    {label}
                    <span className="sr-only">
                      {state === "done" ? " (completado)" : state === "current" ? " (en curso)" : " (pendiente)"}
                    </span>
                  </span>
                </li>
              </Fragment>
            );
          })}
        </ol>
      </div>
    </section>
  );
}
