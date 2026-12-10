"use client";

import { Check } from "lucide-react";
import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";
import type { SizeQuote } from "../hooks";
import { SIZE_CATEGORIES } from "../order-prefill";
import { SIZE_UI, type SizeCategory } from "../schemas";
import { formatMoney } from "./order-format";
import { SizeIcon } from "./size-icon";

/**
 * Tamaño del paquete como grupo de opciones (radios nativos: flechas para
 * moverse, espacio para elegir). Cada opción muestra el icono, la referencia de
 * equipaje, ejemplos y, si ya hay precio, su total estimado.
 *
 * Móvil: una fila por opción. Desde `sm`: tres columnas.
 */
export function SizeSelector({
  name,
  value,
  onChange,
  onBlur,
  quotes,
  showTotals,
  labelledBy,
  invalid,
  inputRef,
  ...aria
}: {
  name: string;
  value: SizeCategory | undefined;
  onChange: (size: SizeCategory) => void;
  onBlur?: () => void;
  quotes: Record<SizeCategory, SizeQuote>;
  /** `true` cuando hay un precio válido que cotizar. */
  showTotals: boolean;
  labelledBy: string;
  invalid?: boolean;
  /** Recibe la primera opción, para poder enfocar el grupo al validar. */
  inputRef?: (element: HTMLInputElement | null) => void;
  /** Los inyecta `FormControl`: enlazan la descripción y el error con el grupo. */
  id?: string;
  "aria-describedby"?: string;
  "aria-invalid"?: boolean;
}) {
  return (
    <div
      role="radiogroup"
      id={aria.id}
      aria-labelledby={labelledBy}
      aria-describedby={aria["aria-describedby"]}
      aria-invalid={aria["aria-invalid"] || invalid || undefined}
      aria-required
      className="grid gap-3 sm:grid-cols-3"
    >
      {SIZE_CATEGORIES.map((size, index) => {
        const ui = SIZE_UI[size];
        const selected = value === size;
        const quote = quotes[size];
        return (
          <label
            key={size}
            className={cn(
              "relative flex cursor-pointer items-center gap-3 rounded-[16px] border p-4 transition-colors sm:flex-col sm:items-start",
              selected
                ? "border-primary bg-primary-soft ring-1 ring-primary"
                : invalid
                  ? "border-destructive bg-card"
                  : "border-hairline bg-card hover:border-muted-soft",
              "has-[input:focus-visible]:outline-2 has-[input:focus-visible]:outline-offset-2 has-[input:focus-visible]:outline-primary",
            )}
          >
            <input
              ref={index === 0 ? inputRef : undefined}
              type="radio"
              name={name}
              value={size}
              checked={selected}
              onChange={() => onChange(size)}
              onBlur={onBlur}
              className="sr-only"
            />
            <span
              aria-hidden
              className={cn(
                "inline-flex size-10 shrink-0 items-center justify-center rounded-[12px] [&_svg]:size-5",
                selected ? "bg-background text-primary" : "bg-surface-strong text-ink",
              )}
            >
              <SizeIcon size={size} />
            </span>
            <span className="min-w-0 flex-1 space-y-0.5">
              <span className="flex items-center gap-1.5 title-sm text-ink">
                {ui.label}
                {selected && <Check aria-hidden className="size-4 text-primary" strokeWidth={2.5} />}
              </span>
              <span className="block caption-strong text-body-text">{ui.luggage}</span>
              <span className="block caption text-body-text">{ui.examples}</span>
            </span>
            {showTotals && (
              <span className="shrink-0 text-right sm:mt-auto sm:w-full sm:border-t sm:border-hairline-soft sm:pt-3 sm:text-left">
                <span className="block caption text-body-text">Total estimado</span>
                {quote.loading ? (
                  <Skeleton className="mt-1 ml-auto h-5 w-20 sm:ml-0" />
                ) : (
                  <span className="block number-display text-sm text-ink">
                    {typeof quote.total === "number" ? formatMoney(quote.total) : "—"}
                  </span>
                )}
              </span>
            )}
          </label>
        );
      })}
    </div>
  );
}
