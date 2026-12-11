import { describe, expect, it } from "vitest";
import { roleLabel, TEAM_ROLES, teamRoleLabel } from "./roles";

describe("roleLabel", () => {
  it("nombra los roles de cliente y de equipo", () => {
    expect(roleLabel("BUYER")).toBe("Comprador");
    expect(roleLabel("TRAVELER")).toBe("Viajero");
    expect(roleLabel("ADMIN")).toBe("Administrador");
    expect(roleLabel("OPS_AGENT")).toBe("Operación");
  });

  it("un rol desconocido se muestra tal cual", () => {
    expect(roleLabel("NUEVO_ROL")).toBe("NUEVO_ROL");
  });

  it("los roles de equipo excluyen a comprador y viajero", () => {
    expect(TEAM_ROLES).not.toContain("BUYER");
    expect(TEAM_ROLES).not.toContain("TRAVELER");
    expect(TEAM_ROLES.every((role) => teamRoleLabel(role) !== role)).toBe(true);
  });
});
