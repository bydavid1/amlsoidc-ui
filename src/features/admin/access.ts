import type { Role } from "@/features/auth/schemas";

/**
 * Rol de equipo que gatea cada sección de /admin. Única fuente para la barra
 * lateral, el guard del layout y las tarjetas de inicio. El rol debe coincidir
 * con el `@Roles(...)` del endpoint del backend: es filtro de NAVEGACIÓN; la
 * autoridad es la API. `ADMIN` es super-rol y accede a todo.
 */

/** "ANY" = cualquier rol de equipo alcanza (hoy solo la home lo usa). */
export type SectionRole = Role | "ANY";

export const ADMIN_SECTIONS: { href: string; role: SectionRole }[] = [
  { href: "/admin", role: "ANY" },
  { href: "/admin/operacion", role: "OPS_AGENT" },
  { href: "/admin/dinero", role: "ADMIN" },
  { href: "/admin/payouts", role: "ADMIN" },
  { href: "/admin/disputas", role: "SOPORTE_DISPUTAS" },
  { href: "/admin/kyc", role: "RIESGO_LEGAL" },
  { href: "/admin/blocklist", role: "RIESGO_LEGAL" },
  { href: "/admin/usuarios", role: "RIESGO_LEGAL" },
  // Sin entrada en la barra lateral: perfil de riesgo, enlazado desde KYC y la ficha de usuario.
  { href: "/admin/viajeros", role: "RIESGO_LEGAL" },
  { href: "/admin/configuracion", role: "ADMIN" },
  { href: "/admin/curaduria", role: "ADMIN" },
  { href: "/admin/equipo", role: "ADMIN" },
];

/**
 * Rol que gatea un pathname (coincidencia por segmento: cubre rutas dinámicas
 * como /admin/kyc/[caseId]). Una ruta sin sección registrada exige `ADMIN`.
 */
export function requiredRoleFor(pathname: string): SectionRole {
  const match = [...ADMIN_SECTIONS]
    .sort((a, b) => b.href.length - a.href.length)
    .find((section) => {
      if (section.href === "/admin") return pathname === "/admin";
      return pathname === section.href || pathname.startsWith(`${section.href}/`);
    });
  return match?.role ?? "ADMIN";
}

/** ¿El usuario (por su `hasRole`) puede entrar en la ruta? */
export function canAccessPath(pathname: string, hasRole: (role: Role) => boolean): boolean {
  const role = requiredRoleFor(pathname);
  return role === "ANY" || hasRole("ADMIN") || hasRole(role);
}
