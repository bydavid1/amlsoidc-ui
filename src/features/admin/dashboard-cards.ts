import type { AdminModerationSummary, AdminOrdersSummary } from "@/features/admin/api";
import { flowCode, flowName } from "@/features/admin/components/admin-format";
import type { Role } from "@/features/auth/schemas";

/**
 * Una tarjeta = dato + a quién le toca verla. Agregar una tarjeta nueva es
 * sumar un objeto a la lista que arma cada builder de abajo, no tocar un
 * `if (role === ...)` en el componente que renderiza — así cuando los roles
 * dejen de ser fijos en código, solo cambia de dónde sale `requiredRole`.
 */
export interface DashboardCard {
  id: string;
  label: string;
  /** Nota bajo la cifra (solo presentación). */
  hint?: string;
  value: number;
  href: string;
  requiredRole: Role;
}

export function ordersCards(summary: AdminOrdersSummary): DashboardCard[] {
  const flowCards: DashboardCard[] = summary.byFlow.map((f) => ({
    id: `orders-flow-${f.flowType}`,
    label: `Pedidos en flujo ${flowCode(f.flowType)}`,
    hint: flowName(f.flowType),
    value: f.count,
    href: "/admin/operacion",
    requiredRole: "OPS_AGENT",
  }));

  // «Pedidos con acción pendiente» está en el bloque Pendientes (pendingCards).
  return flowCards;
}

export function moderationCards(summary: AdminModerationSummary): DashboardCard[] {
  // «Expedientes KYC pendientes» está en el bloque Pendientes (pendingCards).
  return [
    {
      id: "blocklist-count",
      label: "Documentos bloqueados",
      value: summary.blockedDocumentsCount,
      href: "/admin/blocklist",
      requiredRole: "RIESGO_LEGAL",
    },
    {
      id: "travelers-limit-override",
      label: "Viajeros con límite ajustado",
      value: summary.travelersWithLimitOverrideCount,
      href: "/admin/usuarios",
      requiredRole: "RIESGO_LEGAL",
    },
    {
      id: "users-suspended",
      label: "Usuarios suspendidos",
      value: summary.suspendedUsersCount,
      href: "/admin/usuarios",
      requiredRole: "RIESGO_LEGAL",
    },
  ];
}

// ---------- bloque «Pendientes» ----------

/** Estado de la fuente de una tarjeta de pendientes. */
export type PendingSource =
  | { state: "loading" }
  | { state: "error" }
  /** `value`: recuento exacto o «50+» (primera página con continuación). */
  | { state: "ready"; value: string | number };

export interface PendingCard {
  id: string;
  label: string;
  href: string;
  source: PendingSource;
}

export interface PendingSources {
  payoutsDue: PendingSource;
  refundsDue: PendingSource;
  disputesOpen: PendingSource;
  kycPending: PendingSource;
  ordersPendingAction: PendingSource;
}

/**
 * Tarjetas de trabajo pendiente, en orden fijo (dinero primero), filtradas por
 * acceso a la sección de destino con la misma regla que la barra lateral.
 */
export function pendingCards(sources: PendingSources, canAccess: (href: string) => boolean): PendingCard[] {
  const cards: PendingCard[] = [
    { id: "payouts-due", label: "Pagos al viajero pendientes", href: "/admin/payouts", source: sources.payoutsDue },
    { id: "refunds-due", label: "Reembolsos pendientes", href: "/admin/payouts", source: sources.refundsDue },
    { id: "disputes-open", label: "Disputas abiertas", href: "/admin/disputas", source: sources.disputesOpen },
    { id: "kyc-pending", label: "Expedientes KYC pendientes", href: "/admin/kyc", source: sources.kycPending },
    {
      id: "orders-pending-action",
      label: "Pedidos con acción pendiente",
      href: "/admin/operacion?accion=pendiente",
      source: sources.ordersPendingAction,
    },
  ];
  return cards.filter((card) => canAccess(card.href.split("?")[0]));
}

/** ¿La tarjeta tiene trabajo? (`"50+"` cuenta como trabajo). */
export function hasPendingWork(source: PendingSource): boolean {
  if (source.state !== "ready") return false;
  return typeof source.value === "number" ? source.value > 0 : source.value !== "0";
}
