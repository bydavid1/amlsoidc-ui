import { Check, CircleSlash } from "lucide-react";
import { IconTile } from "@/components/feedback/icon-tile";
import { cn } from "@/lib/utils";
import {
  HAPPY_PATH_STEPS,
  happyPathIndex,
  OrderStatus,
  statusLabel,
  statusTextClass,
} from "./order-status";

/**
 * Stepper del flujo feliz. En estados terminales/excepción (CANCELLED,
 * DISPUTED...) no aplica: se muestra solo el aviso del estado.
 *
 * `horizontal` (por defecto) reparte los pasos en 4 → 8 columnas; pensado
 * para cards de ancho completo. `vertical` los lista uno debajo de otro;
 * pensado para columnas estrechas y móvil.
 */
export function StatusStepper({
  status,
  fulfillmentStatus,
  orientation = "horizontal",
}: {
  status: OrderStatus;
  fulfillmentStatus: string | null;
  orientation?: "horizontal" | "vertical";
}) {
  const current = happyPathIndex(status, fulfillmentStatus);

  if (current === -1) {
    return (
      <div className="flex items-center gap-3">
        <IconTile icon={CircleSlash} tone="neutral" size="sm" />
        <p className="body-sm text-body-text">
          Pedido en estado{" "}
          <span className={cn("font-semibold", statusTextClass(status))}>{statusLabel(status)}</span>
        </p>
      </div>
    );
  }

  if (orientation === "vertical") {
    return (
      <ol>
        {HAPPY_PATH_STEPS.map((step, index) => {
          const done = index < current;
          const active = index === current;
          const isLast = index === HAPPY_PATH_STEPS.length - 1;
          return (
            <li
              key={step.key}
              aria-current={active ? "step" : undefined}
              className={cn("relative flex items-start gap-3", !isLast && "pb-3")}
            >
              {!isLast && (
                <span
                  aria-hidden
                  className={cn(
                    "absolute top-6 bottom-0 left-[11px] w-px",
                    done ? "bg-primary" : "bg-hairline",
                  )}
                />
              )}
              <span
                aria-hidden
                className={cn(
                  "relative flex size-6 shrink-0 items-center justify-center rounded-full text-[11px] font-semibold",
                  done && "bg-primary text-primary-foreground",
                  active && "bg-primary text-primary-foreground ring-4 ring-primary-soft",
                  !done && !active && "border border-hairline bg-background text-body-text",
                )}
              >
                {done ? <Check className="size-3.5" /> : index + 1}
              </span>
              <span
                className={cn(
                  "body-sm pt-0.5",
                  active ? "font-semibold text-ink" : done ? "text-ink" : "text-body-text",
                )}
              >
                {step.label}
                {done && <span className="sr-only"> (completado)</span>}
              </span>
            </li>
          );
        })}
      </ol>
    );
  }

  return (
    <ol className="grid grid-cols-4 gap-y-6 sm:grid-cols-8">
      {HAPPY_PATH_STEPS.map((step, index) => {
        const done = index < current;
        const active = index === current;
        return (
          <li
            key={step.key}
            aria-current={active ? "step" : undefined}
            className="flex flex-col items-center gap-2 text-center"
          >
            <span
              aria-hidden
              className={cn(
                "flex size-8 items-center justify-center rounded-full text-xs font-semibold",
                done && "bg-primary-soft text-primary",
                active && "bg-primary text-primary-foreground ring-4 ring-primary-soft",
                !done && !active && "border border-hairline bg-background text-body-text",
              )}
            >
              {done ? <Check className="size-4" /> : index + 1}
            </span>
            <span
              className={cn(
                "caption max-w-20",
                active ? "font-semibold text-ink" : done ? "text-ink" : "text-body-text",
              )}
            >
              {step.label}
              {done && <span className="sr-only"> (completado)</span>}
            </span>
          </li>
        );
      })}
    </ol>
  );
}
