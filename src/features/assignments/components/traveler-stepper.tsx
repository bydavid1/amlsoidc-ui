import { cn } from "@/lib/utils";
import type { TravelerProgress } from "./traveler-steps";

/**
 * Progreso del encargo en segmentos. En móvil se muestra solo el paso en curso
 * ("Paso 2 de 5 · …"); desde `sm`, la etiqueta de cada paso bajo su segmento.
 */
export function TravelerStepper({ progress }: { progress: TravelerProgress }) {
  const { steps, current, complete } = progress;
  return (
    <div className="space-y-2">
      <p aria-hidden className="caption text-body-text sm:hidden">
        {complete ? (
          <span className="font-medium text-ink">{steps[steps.length - 1]}</span>
        ) : (
          <>
            Paso {current + 1} de {steps.length} ·{" "}
            <span className="font-medium text-ink">{steps[current]}</span>
          </>
        )}
      </p>
      <ol aria-label="Progreso del encargo" className="flex gap-1.5">
        {steps.map((label, i) => {
          const state = complete || i < current ? "done" : i === current ? "current" : "pending";
          return (
            <li
              key={`${i}-${label}`}
              aria-current={state === "current" ? "step" : undefined}
              className="min-w-0 flex-1 space-y-2"
            >
              <span
                aria-hidden
                className={cn(
                  "block h-1.5 rounded-full",
                  state === "pending" ? "bg-surface-strong" : "bg-primary",
                )}
              />
              <span
                className={cn(
                  "caption sr-only sm:not-sr-only sm:block sm:leading-snug sm:break-words",
                  state === "current" && "font-medium text-ink",
                  state === "done" && "text-body-text",
                  state === "pending" && "text-muted-soft",
                )}
              >
                {label}
                <span className="sr-only">
                  {state === "done" ? " (completado)" : state === "current" ? " (en curso)" : " (pendiente)"}
                </span>
              </span>
            </li>
          );
        })}
      </ol>
    </div>
  );
}
