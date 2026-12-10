import { cn } from "@/lib/utils";

const WIDTHS = {
  /** Formularios y flujos de un solo paso. */
  narrow: "max-w-[720px]",
  /** Detalle de un recurso. */
  medium: "max-w-[960px]",
  /** Listados y paneles. */
  wide: "max-w-[1200px]",
} as const;

/** Contenedor de página: ancho máximo, márgenes laterales y ritmo vertical comunes. */
export function PageContainer({
  size = "wide",
  className,
  children,
}: {
  size?: keyof typeof WIDTHS;
  className?: string;
  children: React.ReactNode;
}) {
  return (
    <div className={cn("mx-auto w-full space-y-8 px-4 py-8 sm:px-6 sm:py-12", WIDTHS[size], className)}>
      {children}
    </div>
  );
}
