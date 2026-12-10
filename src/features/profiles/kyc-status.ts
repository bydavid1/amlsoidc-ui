/**
 * Estado de la verificación de identidad tal como lo ve el propio viajero en
 * `/cuenta`. Etiquetas propias del espacio de usuario: las de `/admin`
 * describen la cola de revisión y no se reutilizan aquí.
 */

export type KycCaseStatus = "SUBMITTED" | "IN_REVIEW" | "APPROVED" | "REJECTED" | "RETRY_REQUESTED";

const KYC_STATUS_UI: Record<KycCaseStatus, { label: string; className: string }> = {
  SUBMITTED: { label: "Pendiente de revisión", className: "text-ink" },
  IN_REVIEW: { label: "En revisión", className: "text-ink" },
  APPROVED: { label: "Aprobada", className: "text-semantic-up" },
  REJECTED: { label: "Rechazada", className: "text-semantic-down" },
  RETRY_REQUESTED: { label: "Corrección solicitada", className: "text-semantic-down" },
};

/** `null`: el viajero no ha enviado la verificación. Colores solo como texto. */
export function kycStatusDisplay(status: KycCaseStatus | null): { label: string; className: string } {
  return status ? KYC_STATUS_UI[status] : { label: "Sin verificar", className: "text-body-text" };
}

/** Se ofrece «Verificar identidad» mientras la verificación no esté aprobada. */
export function needsIdentityVerification(status: KycCaseStatus | null): boolean {
  return status !== "APPROVED";
}
