import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";

/** Carga de un listado: filas con la misma estructura que `ListRow`. */
export function ListSkeleton({ rows = 3, className }: { rows?: number; className?: string }) {
  return (
    <div
      aria-busy
      aria-label="Cargando"
      className={cn("divide-y divide-hairline-soft overflow-hidden rounded-[24px] border border-hairline", className)}
    >
      {Array.from({ length: rows }).map((_, i) => (
        <div key={i} className="flex items-center gap-4 px-5 py-4">
          <Skeleton className="size-11 shrink-0" />
          <div className="flex-1 space-y-2">
            <Skeleton className="h-4 w-2/5" />
            <Skeleton className="h-3.5 w-1/4" />
          </div>
          <Skeleton className="hidden h-6 w-24 rounded-full sm:block" />
        </div>
      ))}
    </div>
  );
}
