import { describe, expect, it } from "vitest";
import { kycClaimNotice } from "./claim-notice";

const firstClaim = { hasAcceptedAssignment: false, hasMoreAssignments: false };

describe("kycClaimNotice", () => {
  it("sin expediente: pide verificar identidad", () => {
    const notice = kycClaimNotice({ kycStatus: null, ...firstClaim });
    expect(notice).toMatchObject({ kind: "verify", action: true, title: "Verificación de identidad pendiente" });
  });

  it("rechazado o con reenvío solicitado: pide verificar identidad", () => {
    expect(kycClaimNotice({ kycStatus: "REJECTED", ...firstClaim })).toMatchObject({
      kind: "verify",
      action: true,
    });
    expect(kycClaimNotice({ kycStatus: "RETRY_REQUESTED", ...firstClaim })).toMatchObject({
      kind: "verify",
      action: true,
    });
  });

  it("enviado o en revisión: informa sin acción", () => {
    for (const kycStatus of ["SUBMITTED", "IN_REVIEW"] as const) {
      expect(kycClaimNotice({ kycStatus, ...firstClaim })).toEqual({
        kind: "in-review",
        title: "Verificación en revisión",
        description: expect.any(String),
        action: false,
      });
    }
  });

  it("aprobado: sin aviso", () => {
    expect(kycClaimNotice({ kycStatus: "APPROVED", ...firstClaim })).toBeNull();
  });

  it("con una asignación aceptada el gate ya no aplica", () => {
    expect(
      kycClaimNotice({ kycStatus: null, hasAcceptedAssignment: true, hasMoreAssignments: false }),
    ).toBeNull();
  });

  it("con páginas sin cargar no se afirma que sea el primer reclamo", () => {
    expect(
      kycClaimNotice({ kycStatus: null, hasAcceptedAssignment: false, hasMoreAssignments: true }),
    ).toBeNull();
  });
});
