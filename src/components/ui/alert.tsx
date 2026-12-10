import * as React from "react"
import { cva, type VariantProps } from "class-variance-authority"

import { cn } from "@/lib/utils"

/**
 * Aviso en línea. Superficie neutra siempre; el tono solo cambia el color del
 * icono (los semánticos van como texto, nunca como fondo de bloque).
 */
const alertVariants = cva(
  "relative grid w-full grid-cols-[auto_1fr] items-start gap-x-3 gap-y-1 rounded-[16px] border px-4 py-3.5 text-sm [&>svg]:mt-0.5 [&>svg]:size-5 [&>svg]:shrink-0 has-[>svg]:grid-cols-[auto_1fr] [&>:not(svg)]:col-start-2",
  {
    variants: {
      variant: {
        info: "border-primary/20 bg-primary-soft [&>svg]:text-primary",
        neutral: "border-hairline bg-surface-soft [&>svg]:text-body-text",
        success: "border-hairline bg-surface-soft [&>svg]:text-semantic-up",
        warning: "border-hairline bg-surface-soft [&>svg]:text-accent-yellow",
        error: "border-hairline bg-surface-soft [&>svg]:text-semantic-down",
      },
    },
    defaultVariants: { variant: "neutral" },
  }
)

function Alert({
  className,
  variant,
  ...props
}: React.ComponentProps<"div"> & VariantProps<typeof alertVariants>) {
  return (
    <div
      data-slot="alert"
      role={variant === "error" ? "alert" : "status"}
      className={cn(alertVariants({ variant }), className)}
      {...props}
    />
  )
}

function AlertTitle({ className, ...props }: React.ComponentProps<"div">) {
  return <div data-slot="alert-title" className={cn("title-sm text-ink", className)} {...props} />
}

function AlertDescription({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <div data-slot="alert-description" className={cn("body-sm text-body-text [&_p]:leading-relaxed", className)} {...props} />
  )
}

export { Alert, AlertTitle, AlertDescription }
