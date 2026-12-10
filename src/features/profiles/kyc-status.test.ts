import { describe, expect, it } from "vitest";
import { kycStatusDisplay, needsIdentityVerification } from "./kyc-status";

describe("kycStatusDisplay", () => {
  it("etiqueta cada estado del expediente y la ausencia de expediente", () => {
    expect(kycStatusDisplay(null).label).toBe("Sin verificar");
    expect(kycStatusDisplay("SUBMITTED").label).toBe("Pendiente de revisión");
    expect(kycStatusDisplay("IN_REVIEW").label).toBe("En revisión");
    expect(kycStatusDisplay("APPROVED").label).toBe("Aprobada");
    expect(kycStatusDisplay("REJECTED").label).toBe("Rechazada");
    expect(kycStatusDisplay("RETRY_REQUESTED").label).toBe("Corrección solicitada");
  });

  it("usa colores semánticos solo como texto", () => {
    for (const status of [null, "SUBMITTED", "IN_REVIEW", "APPROVED", "REJECTED", "RETRY_REQUESTED"] as const) {
      expect(kycStatusDisplay(status).className).toMatch(/^text-/);
    }
  });
});

describe("needsIdentityVerification", () => {
  it("ofrece verificar mientras no esté aprobada", () => {
    expect(needsIdentityVerification(null)).toBe(true);
    expect(needsIdentityVerification("REJECTED")).toBe(true);
    expect(needsIdentityVerification("IN_REVIEW")).toBe(true);
    expect(needsIdentityVerification("APPROVED")).toBe(false);
  });
});
