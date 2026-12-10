import type { MyKycCase } from "./api";

/**
 * Aviso preventivo del gate de KYC en el espacio de viajar. Espejo de
 * `KycService.assertTravelerCanClaimFirstAssignment` (backend, solo lectura):
 * el reclamo exige un expediente `APPROVED` únicamente mientras el viajero no
 * tenga ninguna asignación `ACCEPTED`. Es un aviso: no bloquea nada y la
 * autoridad sigue siendo el `403 KYC_REQUIRED` del reclamo.
 */
export interface KycClaimNotice {
  kind: "verify" | "in-review";
  title: string;
  description: string;
  /** Muestra la acción «Verificar identidad» hacia `/verificacion`. */
  action: boolean;
}

export interface KycClaimNoticeInput {
  /** Estado del expediente propio; `null` si no hay expediente. */
  kycStatus: MyKycCase["status"] | null;
  /** Alguna asignación `ACCEPTED` entre las páginas cargadas. */
  hasAcceptedAssignment: boolean;
  /** Quedan páginas de `/assignments` sin cargar: no se puede afirmar que no haya asignaciones. */
  hasMoreAssignments: boolean;
}

const VERIFY_DESCRIPTION =
  "Se requiere una verificación de identidad aprobada para reclamar el primer encargo.";

export function kycClaimNotice(input: KycClaimNoticeInput): KycClaimNotice | null {
  if (input.kycStatus === "APPROVED") return null;
  // el gate solo afecta al primer reclamo; ante la duda (páginas sin cargar) no se avisa
  if (input.hasAcceptedAssignment || input.hasMoreAssignments) return null;

  switch (input.kycStatus) {
    case null:
      return {
        kind: "verify",
        title: "Verificación de identidad pendiente",
        description: VERIFY_DESCRIPTION,
        action: true,
      };
    case "RETRY_REQUESTED":
      return {
        kind: "verify",
        title: "Reenvío de verificación solicitado",
        description: VERIFY_DESCRIPTION,
        action: true,
      };
    case "REJECTED":
      return {
        kind: "verify",
        title: "Verificación de identidad rechazada",
        description: VERIFY_DESCRIPTION,
        action: true,
      };
    case "SUBMITTED":
    case "IN_REVIEW":
      return {
        kind: "in-review",
        title: "Verificación en revisión",
        description: "El primer encargo se puede reclamar cuando se apruebe la verificación.",
        action: false,
      };
  }
}
