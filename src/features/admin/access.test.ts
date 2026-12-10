import { describe, expect, it } from "vitest";
import type { Role } from "@/features/auth/schemas";
import { canAccessPath, requiredRoleFor } from "./access";

const as = (...roles: Role[]) => (role: Role) => roles.includes(role);

describe("requiredRoleFor", () => {
  it("resuelve la sección por segmento, también en rutas de detalle", () => {
    expect(requiredRoleFor("/admin")).toBe("ANY");
    expect(requiredRoleFor("/admin/operacion")).toBe("OPS_AGENT");
    expect(requiredRoleFor("/admin/operacion/0aacea71")).toBe("OPS_AGENT");
    expect(requiredRoleFor("/admin/kyc/abc")).toBe("RIESGO_LEGAL");
    expect(requiredRoleFor("/admin/viajeros/abc")).toBe("RIESGO_LEGAL");
    expect(requiredRoleFor("/admin/payouts")).toBe("ADMIN");
    expect(requiredRoleFor("/admin/disputas")).toBe("SOPORTE_DISPUTAS");
  });

  it("no confunde prefijos de texto con segmentos", () => {
    // "/admin/kycx" no es "/admin/kyc"
    expect(requiredRoleFor("/admin/kycx")).toBe("ADMIN");
  });

  it("una ruta sin sección registrada exige ADMIN", () => {
    expect(requiredRoleFor("/admin/desconocida")).toBe("ADMIN");
  });
});

describe("canAccessPath", () => {
  it("ADMIN accede a todo", () => {
    for (const path of ["/admin/payouts", "/admin/kyc", "/admin/disputas", "/admin/operacion"]) {
      expect(canAccessPath(path, as("ADMIN"))).toBe(true);
    }
  });

  it("cada rol de equipo accede solo a lo suyo", () => {
    expect(canAccessPath("/admin/operacion", as("OPS_AGENT"))).toBe(true);
    expect(canAccessPath("/admin/payouts", as("OPS_AGENT"))).toBe(false);
    expect(canAccessPath("/admin/disputas", as("SOPORTE_DISPUTAS"))).toBe(true);
    expect(canAccessPath("/admin/kyc", as("SOPORTE_DISPUTAS"))).toBe(false);
    expect(canAccessPath("/admin/kyc", as("RIESGO_LEGAL"))).toBe(true);
    expect(canAccessPath("/admin/dinero", as("RIESGO_LEGAL"))).toBe(false);
  });

  it("la home admite cualquier rol", () => {
    expect(canAccessPath("/admin", as("OPS_AGENT"))).toBe(true);
    expect(canAccessPath("/admin", as("RIESGO_LEGAL"))).toBe(true);
  });
});
