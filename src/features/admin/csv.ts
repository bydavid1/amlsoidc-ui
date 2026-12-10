/**
 * Construcción de CSV para las exportaciones de la consola (pagos, reembolsos,
 * finanzas). Función pura, sin DOM: la descarga vive en el componente.
 *
 * - Separador `,` y fin de línea `\r\n` (RFC 4180).
 * - BOM UTF-8 al inicio para que Excel detecte la codificación (tildes, ñ).
 * - Celdas de texto que empiezan por `=`, `+`, `-`, `@`, tabulador o retorno de
 *   carro llevan el prefijo `'`: una hoja de cálculo no las evalúa como fórmula
 *   (inyección de fórmulas / CSV injection).
 * - Las cifras se escriben con punto decimal y sin separador de miles.
 */

export const CSV_BOM = "﻿";

export type CsvValue = string | number | null | undefined;

export interface CsvColumn<T> {
  header: string;
  value: (row: T) => CsvValue;
  /** Decimales fijos para valores numéricos (importes: 2). */
  decimals?: number;
}

const FORMULA_PREFIX = /^[=+\-@\t\r]/;
const NEEDS_QUOTES = /[",\r\n]/;

/** Neutraliza una celda de texto que una hoja de cálculo interpretaría como fórmula. */
export function guardFormula(text: string): string {
  return FORMULA_PREFIX.test(text) ? `'${text}` : text;
}

function serialize(value: CsvValue, decimals?: number): string {
  if (value === null || value === undefined) return "";
  if (typeof value === "number") {
    if (!Number.isFinite(value)) return "";
    // Número: no pasa por el filtro de fórmulas (un importe negativo sigue siendo número).
    return decimals === undefined ? String(value) : value.toFixed(decimals);
  }
  return guardFormula(value);
}

function quote(cell: string): string {
  return NEEDS_QUOTES.test(cell) ? `"${cell.replace(/"/g, '""')}"` : cell;
}

/** CSV completo (con BOM) a partir de filas y columnas. */
export function toCsv<T>(rows: readonly T[], columns: readonly CsvColumn<T>[]): string {
  const header = columns.map((column) => quote(guardFormula(column.header))).join(",");
  const lines = rows.map((row) =>
    columns.map((column) => quote(serialize(column.value(row), column.decimals))).join(","),
  );
  return CSV_BOM + [header, ...lines].join("\r\n") + "\r\n";
}

/** Fecha local `YYYY-MM-DD` para el nombre del fichero. */
export function isoDay(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

/** Texto en minúsculas, sin tildes y con guiones: «Pendiente de asignación» → `pendiente-de-asignacion`. */
export function slugify(text: string): string {
  return text
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

/** Nombre del fichero: `pagos-al-viajero-2026-12-10.csv`. */
export function csvFileName(base: string, date: Date): string {
  return `${slugify(base)}-${isoDay(date)}.csv`;
}
