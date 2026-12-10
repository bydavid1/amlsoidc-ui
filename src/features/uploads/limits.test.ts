import { describe, expect, it } from "vitest";
import {
  UPLOAD_ACCEPTED_FORMATS_TEXT,
  UPLOAD_MAX_FILE_SIZE_BYTES,
  formatFileSize,
  uploadErrorMessage,
  validateUploadFile,
} from "./limits";

describe("validateUploadFile", () => {
  it("acepta JPEG, PNG y WEBP hasta el límite incluido", () => {
    expect(validateUploadFile({ type: "image/jpeg", size: 1_000 })).toBeNull();
    expect(validateUploadFile({ type: "image/png", size: UPLOAD_MAX_FILE_SIZE_BYTES })).toBeNull();
    expect(validateUploadFile({ type: "image/webp", size: 5_000_000 })).toBeNull();
  });

  it("rechaza un archivo por encima del límite de la API (10 000 000 bytes)", () => {
    expect(UPLOAD_MAX_FILE_SIZE_BYTES).toBe(10_000_000);
    expect(validateUploadFile({ type: "image/jpeg", size: UPLOAD_MAX_FILE_SIZE_BYTES + 1 })).toBe(
      "FILE_TOO_LARGE",
    );
  });

  it("rechaza formatos no admitidos antes que el tamaño", () => {
    expect(validateUploadFile({ type: "application/pdf", size: 50_000_000 })).toBe(
      "UNSUPPORTED_FILE_TYPE",
    );
    expect(validateUploadFile({ type: "image/heic", size: 1_000 })).toBe("UNSUPPORTED_FILE_TYPE");
  });

  it("sin archivo", () => {
    expect(validateUploadFile(undefined)).toBe("FILE_REQUIRED");
  });
});

describe("formatFileSize", () => {
  it("usa unidades decimales, como el límite de la API", () => {
    expect(formatFileSize(512)).toBe("512 B");
    expect(formatFileSize(2_460)).toBe("2.5 KB");
    expect(formatFileSize(10_000_000)).toBe("10 MB");
    expect(formatFileSize(10_240_000)).toBe("10.2 MB");
  });

  it("el texto de ayuda sale de la constante", () => {
    expect(UPLOAD_ACCEPTED_FORMATS_TEXT).toBe("JPEG, PNG o WEBP · Máx. 10 MB");
  });
});

describe("uploadErrorMessage", () => {
  it("FILE_TOO_LARGE indica el tamaño del archivo y el máximo", () => {
    expect(uploadErrorMessage({ code: "FILE_TOO_LARGE" }, 12_400_000)).toBe(
      "El archivo pesa 12.4 MB y el máximo es 10 MB. Usa una imagen de menor resolución o comprímela.",
    );
  });

  it("FILE_TOO_LARGE sin tamaño conocido indica el máximo", () => {
    expect(uploadErrorMessage({ code: "FILE_TOO_LARGE" })).toContain("tamaño máximo de 10 MB");
  });

  it("un 413 del límite duro se trata como archivo demasiado grande", () => {
    expect(uploadErrorMessage({ code: "PAYLOAD_TOO_LARGE", status: 413 })).toContain("10 MB");
  });

  it("formato no admitido y error desconocido", () => {
    expect(uploadErrorMessage({ code: "UNSUPPORTED_FILE_TYPE" })).toContain("JPEG, PNG o WEBP");
    expect(uploadErrorMessage({ code: "INTERNAL_ERROR" })).toBe(
      "No se pudo subir el archivo. Inténtalo de nuevo.",
    );
  });
});
