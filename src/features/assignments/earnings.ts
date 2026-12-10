import type { Assignment } from "./api";

/**
 * Situación de un encargo reclamado desde el punto de vista del trabajo del
 * viajero. Sin React ni llamadas a la API: solo lee el estado que devuelve
 * `GET /assignments`.
 *
 * El trabajo del viajero termina cuando el backend pasa el payout de `NOT_DUE`
 * a `DUE` (`payments.service.ts`, `onOrderStatusChanged`):
 * - Flujo C (`BRINGO_PURCHASES_HUB_DELIVERY`): al llegar a `READY_FOR_DELIVERY`,
 *   cuando Operaciones recibe el paquete en el hub.
 * - Flujos A y B (cualquier otro flujo): al llegar a `DELIVERED`.
 * `COMPLETED` siempre viene después de `DELIVERED`.
 *
 * Si el pago ya se ejecutó lo dice `payoutStatus` (`PAID_OUT`), que la API
 * expone desde el 2026-12-10; con una API anterior el campo falta y el resumen
 * no separa pagado de pendiente.
 */
export type TravelerWorkState =
  /** El viajero aún tiene trabajo pendiente o en espera de otra parte. */
  | "in-progress"
  /** Encargo activo con una excepción (disputa, entrega fallida): el pago no es seguro. */
  | "on-hold"
  /** El trabajo del viajero terminó (payout exigible según el flujo). */
  | "completed"
  /** Asignación cancelada o pedido cancelado o expirado: no cuenta. */
  | "closed";

const HUB_FLOW = "BRINGO_PURCHASES_HUB_DELIVERY";

type WorkInput = Pick<Assignment, "status" | "orderStatus" | "flowType">;

export function travelerWorkState(assignment: WorkInput): TravelerWorkState {
  if (assignment.status !== "ACCEPTED") return "closed";
  switch (assignment.orderStatus) {
    case "ASSIGNED":
    case "SOURCING":
    case "IN_TRANSIT":
      return "in-progress";
    case "READY_FOR_DELIVERY":
      // en el hub el trabajo del viajero ya terminó; en A y B aún entrega él
      return assignment.flowType === HUB_FLOW ? "completed" : "in-progress";
    case "DELIVERED":
    case "COMPLETED":
      return "completed";
    case "CANCELLED":
    case "EXPIRED":
      return "closed";
    default:
      // DISPUTED, DELIVERY_FAILED o un estado desconocido: no se suma
      return "on-hold";
  }
}

export interface EarningsGroup {
  count: number;
  amount: number;
}

export interface TravelerEarnings {
  /** Encargos en curso (sin excepciones) y suma de `travelerRewardAmount`. */
  inProgress: EarningsGroup;
  /** Encargos cuyo trabajo terminó y suma de `travelerRewardAmount`. */
  completed: EarningsGroup;
  /** Completados cuyo pago aún no se registró como ejecutado. */
  awaitingPayout: EarningsGroup;
  /** Completados con el pago ejecutado (`PAID_OUT`). */
  paidOut: EarningsGroup;
  /** La API informa `payoutStatus`: solo entonces se separa pagado de pendiente. */
  payoutKnown: boolean;
  /** Encargos activos con excepción, fuera de las sumas. */
  onHoldCount: number;
}

type EarningsInput = WorkInput &
  Pick<Assignment, "travelerRewardAmount"> &
  Partial<Pick<Assignment, "payoutStatus">>;

/** Suma en centavos para no acumular error de coma flotante. */
function toCents(amount: number): number {
  return Math.round(amount * 100);
}

/** Resumen de pagos sobre la lista recibida (las páginas cargadas, no el total de la API). */
export function summarizeTravelerEarnings(assignments: readonly EarningsInput[]): TravelerEarnings {
  let inProgressCount = 0;
  let inProgressCents = 0;
  let completedCount = 0;
  let completedCents = 0;
  let paidCount = 0;
  let paidCents = 0;
  let onHoldCount = 0;
  let payoutKnown = true;

  for (const assignment of assignments) {
    const state = travelerWorkState(assignment);
    if (state === "in-progress") {
      inProgressCount += 1;
      inProgressCents += toCents(assignment.travelerRewardAmount);
    } else if (state === "completed") {
      completedCount += 1;
      completedCents += toCents(assignment.travelerRewardAmount);
      if (assignment.payoutStatus === undefined) payoutKnown = false;
      if (assignment.payoutStatus === "PAID_OUT") {
        paidCount += 1;
        paidCents += toCents(assignment.travelerRewardAmount);
      }
    } else if (state === "on-hold") {
      onHoldCount += 1;
    }
  }

  return {
    inProgress: { count: inProgressCount, amount: inProgressCents / 100 },
    completed: { count: completedCount, amount: completedCents / 100 },
    awaitingPayout: { count: completedCount - paidCount, amount: (completedCents - paidCents) / 100 },
    paidOut: { count: paidCount, amount: paidCents / 100 },
    payoutKnown,
    onHoldCount,
  };
}

export interface AssignmentGroups<T> {
  /** En curso y con excepción: lo que requiere seguimiento. */
  active: T[];
  completed: T[];
  closed: T[];
}

/** Reparte los encargos por pestaña conservando el orden recibido (más recientes primero). */
export function groupAssignmentsByWorkState<T extends WorkInput>(
  assignments: readonly T[],
): AssignmentGroups<T> {
  const groups: AssignmentGroups<T> = { active: [], completed: [], closed: [] };
  for (const assignment of assignments) {
    const state = travelerWorkState(assignment);
    if (state === "completed") groups.completed.push(assignment);
    else if (state === "closed") groups.closed.push(assignment);
    else groups.active.push(assignment);
  }
  return groups;
}

/** Conteo de lo cargado; con más páginas en la API se marca como mínimo: «50+». */
export function loadedCountLabel(count: number, hasMore: boolean): string {
  return hasMore ? `${count}+` : String(count);
}
