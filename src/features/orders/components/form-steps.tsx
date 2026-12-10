import { Check } from "lucide-react";
import { cn } from "@/lib/utils";

/**
 * Indicador de pasos compacto: una barra por paso con su nombre debajo.
 * Cabe en una fila desde 320px; el paso actual lleva `aria-current="step"`.
 */
export function FormSteps({ steps, current }: { steps: readonly string[]; current: number }) {
  return (
    <nav aria-label={`Paso ${current + 1} de ${steps.length}`}>
      <ol
        className="grid gap-2"
        style={{ gridTemplateColumns: `repeat(${steps.length}, minmax(0, 1fr))` }}
      >
        {steps.map((label, index) => {
          const done = index < current;
          const active = index === current;
          return (
            <li
              key={label}
              aria-current={active ? "step" : undefined}
              className="min-w-0 space-y-2"
            >
              <span
                aria-hidden
                className={cn("block h-1 rounded-full", done || active ? "bg-primary" : "bg-hairline")}
              />
              <span
                className={cn(
                  "flex min-w-0 items-center gap-1.5 text-sm",
                  active ? "font-semibold text-ink" : done ? "font-medium text-ink" : "text-body-text",
                )}
              >
                <span
                  aria-hidden
                  className={cn(
                    "inline-flex size-5 shrink-0 items-center justify-center rounded-full text-[11px] font-semibold",
                    done || active
                      ? "bg-primary text-primary-foreground"
                      : "bg-surface-strong text-body-text",
                  )}
                >
                  {done ? <Check className="size-3" /> : index + 1}
                </span>
                <span className="truncate">{label}</span>
                {done && <span className="sr-only">(completado)</span>}
              </span>
            </li>
          );
        })}
      </ol>
    </nav>
  );
}
