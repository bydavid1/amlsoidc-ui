import { describe, expect, it } from "vitest";
import { flowCode, flowLabel, flowName, formatMoney, personLabel, roleLabel } from "./admin-format";

describe("admin-format", () => {
  it("formatea importes con símbolo y separador de miles", () => {
    expect(formatMoney(1180.5)).toBe("$1,180.50");
    expect(formatMoney(0)).toBe("$0.00");
  });

  it("no falla con un código de moneda desconocido", () => {
    expect(formatMoney(12, "XX1")).toBe("12.00");
  });

  it("traduce el flujo de cumplimiento y conserva valores desconocidos", () => {
    expect(flowCode("BRINGO_PURCHASES_HUB_DELIVERY")).toBe("C");
    expect(flowCode("TRAVELER_PURCHASES_PRODUCT")).toBe("A");
    expect(flowName("BRINGO_PURCHASES_DIRECT_DELIVERY")).toBe("Entrega directa");
    expect(flowLabel("BRINGO_PURCHASES_HUB_DELIVERY")).toBe("Flujo C · Entrega por hub");
    expect(flowCode("OTRO")).toBe("OTRO");
  });

  it("traduce roles de cliente y de equipo", () => {
    expect(roleLabel("BUYER")).toBe("Comprador");
    expect(roleLabel("TRAVELER")).toBe("Viajero");
    expect(roleLabel("RIESGO_LEGAL")).toBe("Riesgo / Legal");
  });

  it("usa el correo cuando no hay nombre", () => {
    expect(personLabel(null, "a@b.test")).toBe("a@b.test");
    expect(personLabel("  ", "a@b.test")).toBe("a@b.test");
    expect(personLabel("Diego", "a@b.test")).toBe("Diego");
  });
});
