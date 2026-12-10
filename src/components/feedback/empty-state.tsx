import { cn } from "@/lib/utils";

/**
 * Estado vacío: ilustración, título, una línea de contexto y la acción que lo
 * resuelve. `compact` reduce el espacio para usarlo dentro de una card.
 */
export function EmptyState({
  illustration,
  title,
  description,
  action,
  compact = false,
  className,
}: {
  illustration?: React.ReactNode;
  title: string;
  description?: string;
  action?: React.ReactNode;
  compact?: boolean;
  className?: string;
}) {
  return (
    <div
      className={cn(
        "flex flex-col items-center text-center",
        compact ? "gap-3 px-4 py-8" : "gap-4 rounded-[24px] border border-dashed border-hairline px-6 py-12 sm:py-16",
        className,
      )}
    >
      {illustration && (
        <div className={cn("text-primary", compact ? "h-20 w-28" : "h-28 w-40")}>{illustration}</div>
      )}
      <div className="max-w-sm space-y-1.5">
        <h3 className="title-md text-ink">{title}</h3>
        {description && <p className="body-sm text-body-text">{description}</p>}
      </div>
      {action && <div className="mt-1 flex flex-wrap justify-center gap-2">{action}</div>}
    </div>
  );
}
