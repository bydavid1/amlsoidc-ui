"use client";

import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

/** Lo mínimo de un `useInfiniteQuery` que necesita el pie de una cola. */
export interface PagedQueryState {
  hasNextPage: boolean;
  isFetchingNextPage: boolean;
  isFetchNextPageError: boolean;
  fetchNextPage: () => Promise<unknown>;
}

/**
 * Pie de una cola paginada: cuántas filas hay cargadas y «Cargar más» mientras
 * la API devuelva `nextCursor`. Sin total: la API no lo da.
 */
export function LoadMore({
  query,
  loaded,
  noun,
  className,
}: {
  query: PagedQueryState;
  loaded: number;
  /** Singular y plural con el participio concordado: `["pedido cargado", "pedidos cargados"]`. */
  noun: [string, string];
  className?: string;
}) {
  if (loaded === 0 && !query.hasNextPage) return null;
  const word = loaded === 1 ? noun[0] : noun[1];

  return (
    <div
      className={cn(
        "flex flex-col items-stretch gap-3 sm:flex-row sm:items-center sm:justify-between",
        className,
      )}
    >
      <p className="caption text-body-text" aria-live="polite">
        <span className="number-display text-sm text-ink">{loaded}</span> {word}
        {query.hasNextPage ? " · Hay más resultados" : " · Listado completo"}
        {query.isFetchNextPageError && (
          <span className="block text-semantic-down">No se pudo cargar la página siguiente. Reintenta.</span>
        )}
      </p>
      {query.hasNextPage && (
        <Button
          variant="outline"
          className="max-sm:w-full"
          disabled={query.isFetchingNextPage}
          onClick={() => void query.fetchNextPage()}
        >
          {query.isFetchingNextPage ? "Cargando…" : query.isFetchNextPageError ? "Reintentar" : "Cargar más"}
        </Button>
      )}
    </div>
  );
}
