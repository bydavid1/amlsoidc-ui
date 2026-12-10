/**
 * Tipos de documento de identidad aceptados por la API
 * (`IdentityDocumentDto` del backend). Módulo sin dependencias de React para
 * poder usarse en esquemas de formulario y en pruebas.
 */
export const IDENTITY_DOCUMENT_TYPES = ["DUI", "PASSPORT", "DRIVER_LICENSE", "NATIONAL_ID"] as const;
export type IdentityDocumentType = (typeof IDENTITY_DOCUMENT_TYPES)[number];

export const DOCUMENT_TYPE_OPTIONS: { value: IdentityDocumentType; label: string }[] = [
  { value: "DUI", label: "DUI" },
  { value: "PASSPORT", label: "Pasaporte" },
  { value: "DRIVER_LICENSE", label: "Licencia de conducir" },
  { value: "NATIONAL_ID", label: "Documento nacional" },
];

/**
 * Misma normalización que `IdentityDocumentService.fingerprint` del backend:
 * mayúsculas y solo caracteres alfanuméricos. El backend exige 3–64 tras normalizar.
 */
export function normalizeDocumentNumber(value: string): string {
  return value.trim().toUpperCase().replace(/[^A-Z0-9]/g, "");
}
