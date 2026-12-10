/**
 * Paginación por cursor de las colas de administración (R-06/R-45): el backend
 * devuelve `meta.nextCursor` (null en la última página) y acepta `cursor` y
 * `limit` (1–100). Lógica pura, sin React ni red: se prueba en node.
 */

/** Tamaño de página de las colas en pantalla. */
export const ADMIN_PAGE_SIZE = 50;

/** Tamaño de página de las exportaciones (máximo que acepta la API). */
export const EXPORT_PAGE_SIZE = 100;

/** Tope de filas de una exportación CSV. */
export const EXPORT_ROW_CAP = 2000;

export interface CursorPage<T> {
  items: T[];
  nextCursor: string | null;
}

/** Filas de todas las páginas cargadas, en orden. */
export function flattenPages<T>(pages: readonly CursorPage<T>[] | undefined): T[] {
  return pages ? pages.flatMap((page) => page.items) : [];
}

/**
 * Recuento para un indicador de cola a partir de la PRIMERA página: si hay más
 * páginas, `"50+"` (no se conoce el total; la API no lo da).
 */
export function headCountLabel(page: CursorPage<unknown> | undefined): string | undefined {
  if (!page) return undefined;
  return page.nextCursor ? `${page.items.length}+` : String(page.items.length);
}

/** Recuento de lo cargado: `"50+"` si quedan páginas por cargar. */
export function loadedCountLabel(loaded: number, hasMore: boolean): string {
  return hasMore ? `${loaded}+` : String(loaded);
}

export interface CollectedRows<T> {
  rows: T[];
  /** true si se alcanzó el tope y la API tenía más filas. */
  truncated: boolean;
}

/**
 * Recorre las páginas con el cursor hasta agotarlas o hasta `cap` filas.
 * Se detiene también si la API repite un cursor (protección ante un bucle).
 */
export async function collectPages<T>(
  fetchPage: (cursor: string | null) => Promise<CursorPage<T>>,
  cap: number = EXPORT_ROW_CAP,
): Promise<CollectedRows<T>> {
  const rows: T[] = [];
  const seen = new Set<string>();
  let cursor: string | null = null;

  for (;;) {
    const page: CursorPage<T> = await fetchPage(cursor);
    rows.push(...page.items);

    if (rows.length >= cap) {
      const truncated = rows.length > cap || page.nextCursor !== null;
      return { rows: rows.slice(0, cap), truncated };
    }
    if (!page.nextCursor || seen.has(page.nextCursor)) {
      return { rows, truncated: false };
    }
    seen.add(page.nextCursor);
    cursor = page.nextCursor;
  }
}
