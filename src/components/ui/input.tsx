import * as React from "react"

import { cn } from "@/lib/utils"

/**
 * Campo de texto del design system: 48px de alto, radio 12px, texto de 16px
 * (evita el zoom automático de iOS). Misma altura que `SelectTrigger`.
 */
const Input = React.forwardRef<HTMLInputElement, React.ComponentProps<"input">>(
  ({ className, type, ...props }, ref) => {
    return (
      <input
        type={type}
        ref={ref}
        data-slot="input"
        className={cn(
          "h-12 w-full min-w-0 rounded-[12px] border border-hairline bg-background px-4 text-base text-ink transition-[color,border-color,box-shadow] outline-none placeholder:text-muted-foreground hover:border-muted-soft focus-visible:border-primary focus-visible:ring-4 focus-visible:ring-primary/15 disabled:cursor-not-allowed disabled:bg-surface-soft disabled:text-body-text aria-invalid:border-destructive aria-invalid:ring-4 aria-invalid:ring-destructive/10 file:mr-3 file:h-8 file:rounded-full file:border-0 file:bg-surface-strong file:px-3 file:text-sm file:font-medium file:text-ink",
          className
        )}
        {...props}
      />
    )
  }
)

Input.displayName = "Input"

export { Input }
