import { ChevronRight } from "lucide-react";
import Link from "next/link";
import { cn } from "@/lib/utils";

/** Contenedor de filas: una sola card con separadores, en lugar de una card por elemento. */
export function ListCard({ className, children }: { className?: string; children: React.ReactNode }) {
  return (
    <ul
      className={cn(
        "divide-y divide-hairline-soft overflow-hidden rounded-[24px] border border-hairline bg-card",
        className,
      )}
    >
      {children}
    </ul>
  );
}

/**
 * Fila de listado: elemento inicial (icono o imagen), título, metadatos y
 * contenido final (importe, estado). Con `href` toda la fila es un enlace.
 * En móvil el contenido final pasa debajo del título.
 */
export function ListRow({
  leading,
  title,
  meta,
  trailing,
  href,
  className,
}: {
  leading?: React.ReactNode;
  title: React.ReactNode;
  meta?: React.ReactNode;
  trailing?: React.ReactNode;
  href?: string;
  className?: string;
}) {
  const body = (
    <>
      {leading}
      <div className="flex min-w-0 flex-1 flex-col gap-2 sm:flex-row sm:items-center sm:justify-between sm:gap-4">
        <div className="min-w-0 space-y-0.5">
          <p className="title-sm break-words text-ink">{title}</p>
          {meta && <div className="caption text-body-text">{meta}</div>}
        </div>
        {trailing && <div className="flex shrink-0 flex-wrap items-center gap-3">{trailing}</div>}
      </div>
      {href && <ChevronRight aria-hidden className="size-5 shrink-0 self-center text-muted-soft" />}
    </>
  );
  // En móvil el contenido final pasa debajo del título: el icono se alinea arriba.
  const rowClass = cn("flex items-start gap-4 px-4 py-4 sm:items-center sm:px-5", className);
  return (
    <li>
      {href ? (
        <Link
          href={href}
          className={cn(
            rowClass,
            "transition-colors hover:bg-surface-soft focus-visible:bg-surface-soft focus-visible:outline-none",
          )}
        >
          {body}
        </Link>
      ) : (
        <div className={rowClass}>{body}</div>
      )}
    </li>
  );
}
