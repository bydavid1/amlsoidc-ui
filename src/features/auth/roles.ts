import type { Role } from "@/features/auth/schemas";

/**
 * Roles y su nombre visible. Viven en `auth` porque los usan el espacio de
 * usuario (`/cuenta`, cabecera) y la consola de operación por igual.
 */

/** Roles de equipo (gestionables en /admin/equipo). BUYER y TRAVELER no aplican aquí. */
export const TEAM_ROLES: Role[] = ["ADMIN", "OPS_AGENT", "SOPORTE_DISPUTAS", "RIESGO_LEGAL"];

export const TEAM_ROLE_LABELS: Record<string, string> = {
  ADMIN: "Administrador",
  OPS_AGENT: "Operación",
  SOPORTE_DISPUTAS: "Soporte de disputas",
  RIESGO_LEGAL: "Riesgo / Legal",
};

const CUSTOMER_ROLE_LABELS: Record<string, string> = {
  BUYER: "Comprador",
  TRAVELER: "Viajero",
};

export function teamRoleLabel(role: string): string {
  return TEAM_ROLE_LABELS[role] ?? role;
}

/** Rol de cliente o de equipo en texto. */
export function roleLabel(role: string): string {
  return CUSTOMER_ROLE_LABELS[role] ?? teamRoleLabel(role);
}
