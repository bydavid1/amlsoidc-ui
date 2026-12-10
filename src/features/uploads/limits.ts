/**
 * Reglas de `POST /uploads` replicadas en el cliente para fallar rápido, antes
 * de subir. La autoridad sigue siendo la API.
 *
 * Tamaño máximo: espejo de `UPLOADS_MAX_FILE_SIZE_BYTES` de la API
 * (`amlsoidc/src/core/config/env.validation.ts`, 10 000 000 bytes por defecto;
 * la comprobación está en `UploadsService.upload`). Si se cambia esa variable en
 * un entorno, hay que cambiar esta constante: la API seguirá respondiendo
 * `422 FILE_TOO_LARGE` con el valor real.
 */
export const UPLOAD_MAX_FILE_SIZE_BYTES = 10_000_000;

/** Tipos que acepta `POST /uploads` (`uploads.controller.ts`). */
export const UPLOAD_ALLOWED_MIME_TYPES = ["image/jpeg", "image/png", "image/webp"] as const;

/** Valor para el atributo `accept` del `<input type="file">`. */
export const UPLOAD_ACCEPT = UPLOAD_ALLOWED_MIME_TYPES.join(",");

/**
 * Tamaño legible en unidades decimales (1 MB = 1 000 000 bytes), las mismas que
 * usa el límite de la API: así un archivo de «10.2 MB» se lee como mayor que
 * «10 MB».
 */
export function formatFileSize(bytes: number): string {
  if (bytes < 1000) return `${bytes} B`;
  if (bytes < 1_000_000) return `${trimDecimal(bytes / 1000)} KB`;
  return `${trimDecimal(bytes / 1_000_000)} MB`;
}

function trimDecimal(value: number): string {
  // 10.0 → «10»; 9.95 → «10» (toFixed redondea); 2.46 → «2.5»
  return value.toFixed(1).replace(/\.0$/, "");
}

/** Texto de ayuda de la zona de carga: «JPEG, PNG o WEBP · Máx. 10 MB». */
export const UPLOAD_ACCEPTED_FORMATS_TEXT = `JPEG, PNG o WEBP · Máx. ${formatFileSize(UPLOAD_MAX_FILE_SIZE_BYTES)}`;

export type UploadValidationCode = "FILE_REQUIRED" | "UNSUPPORTED_FILE_TYPE" | "FILE_TOO_LARGE";

/** Comprobación previa a la subida; `null` si el archivo se puede enviar. */
export function validateUploadFile(
  file: { size: number; type: string } | null | undefined,
): UploadValidationCode | null {
  if (!file) return "FILE_REQUIRED";
  if (!(UPLOAD_ALLOWED_MIME_TYPES as readonly string[]).includes(file.type)) {
    return "UNSUPPORTED_FILE_TYPE";
  }
  // misma comparación que la API: `file.size > maxFileSizeBytes`
  if (file.size > UPLOAD_MAX_FILE_SIZE_BYTES) return "FILE_TOO_LARGE";
  return null;
}

const UPLOAD_ERROR_MESSAGES: Record<string, string> = {
  FILE_REQUIRED: "Selecciona un archivo.",
  UNSUPPORTED_FILE_TYPE: "Formato no admitido. Usa una imagen JPEG, PNG o WEBP.",
  FILE_TOO_LARGE: `El archivo supera el tamaño máximo de ${formatFileSize(UPLOAD_MAX_FILE_SIZE_BYTES)}. Usa una imagen de menor resolución o comprímela.`,
};

/**
 * Mensaje para un código de error de la subida (de `validateUploadFile` o de la
 * API). Con el tamaño del archivo, el mensaje de `FILE_TOO_LARGE` lo incluye.
 * `413` lo devuelve el límite duro de multer (20 MB) antes de llegar al servicio.
 */
export function uploadErrorMessage(
  error: { code?: string; status?: number },
  fileSizeBytes?: number,
): string {
  const code = error.status === 413 ? "FILE_TOO_LARGE" : error.code;
  if (code === "FILE_TOO_LARGE" && fileSizeBytes !== undefined) {
    return `El archivo pesa ${formatFileSize(fileSizeBytes)} y el máximo es ${formatFileSize(UPLOAD_MAX_FILE_SIZE_BYTES)}. Usa una imagen de menor resolución o comprímela.`;
  }
  return (code && UPLOAD_ERROR_MESSAGES[code]) || "No se pudo subir el archivo. Inténtalo de nuevo.";
}
