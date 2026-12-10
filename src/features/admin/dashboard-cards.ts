import { AdminModerationSummary, AdminOrdersSummary } from "@/features/admin/api";
import { flowCode, flowName } from "@/features/admin/components/admin-format";
import { Role } from "@/features/auth/schemas";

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

  return [
    ...flowCards,
    {
      id: "orders-pending-action",
      label: "Pedidos con acción pendiente",
      value: summary.pendingActionCount,
      href: "/admin/operacion",
      requiredRole: "OPS_AGENT",
    },
  ];
}

export function moderationCards(summary: AdminModerationSummary): DashboardCard[] {
  return [
    {
      id: "kyc-pending",
      label: "Expedientes KYC pendientes",
      value: summary.kycPendingCount,
      href: "/admin/kyc",
      requiredRole: "RIESGO_LEGAL",
    },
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
