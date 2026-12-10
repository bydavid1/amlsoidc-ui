import type { AvailableOrder } from "./api";

/**
 * Ordenación en cliente de los encargos disponibles de un viaje. La API
 * devuelve como máximo 50 sin parámetro de orden; aquí solo se reordena lo
 * recibido. Sin React: se prueba en `sort-available.test.ts`.
 */
export type AvailableOrderSort = "recent" | "reward" | "needed-by";

export const AVAILABLE_ORDER_SORT_OPTIONS: { value: AvailableOrderSort; label: string }[] = [
  { value: "recent", label: "Más recientes" },
  { value: "reward", label: "Mayor pago" },
  { value: "needed-by", label: "Fecha límite más próxima" },
];

export function isAvailableOrderSort(value: string): value is AvailableOrderSort {
  return AVAILABLE_ORDER_SORT_OPTIONS.some((option) => option.value === value);
}

type SortInput = Pick<AvailableOrder, "id" | "createdAt" | "travelerRewardAmount" | "neededBy">;

function time(iso: string): number {
  const value = Date.parse(iso);
  return Number.isNaN(value) ? 0 : value;
}

/** Más reciente primero; a igualdad, por id para que el orden sea estable entre refrescos. */
function byRecent(a: SortInput, b: SortInput): number {
  return time(b.createdAt) - time(a.createdAt) || a.id.localeCompare(b.id);
}

const COMPARATORS: Record<AvailableOrderSort, (a: SortInput, b: SortInput) => number> = {
  recent: byRecent,
  reward: (a, b) => b.travelerRewardAmount - a.travelerRewardAmount || byRecent(a, b),
  // sin fecha límite van al final: no tienen urgencia
  "needed-by": (a, b) => {
    if (a.neededBy === null && b.neededBy === null) return byRecent(a, b);
    if (a.neededBy === null) return 1;
    if (b.neededBy === null) return -1;
    return time(a.neededBy) - time(b.neededBy) || byRecent(a, b);
  },
};

/** Devuelve una copia ordenada; no modifica la lista recibida (viene de la caché de TanStack Query). */
export function sortAvailableOrders<T extends SortInput>(orders: readonly T[], sort: AvailableOrderSort): T[] {
  return [...orders].sort(COMPARATORS[sort]);
}
