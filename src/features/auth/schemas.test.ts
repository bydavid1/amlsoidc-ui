import { describe, expect, it } from "vitest";
import { loginFormSchema, registerFormSchema, toRegisterInput } from "./schemas";

/**
 * R-02: el registro estuvo caído porque el formulario no enviaba el documento
 * de identidad que exige `RegisterDto`. Estas pruebas fijan el contrato.
 */
const valid = {
  email: "maria@example.com",
  password: "S3cure-password",
  confirmPassword: "S3cure-password",
  documentCountryIso2: "SV",
  documentType: "DUI" as const,
  documentNumber: "01234567-8",
};

describe("registerFormSchema", () => {
  it("acepta un registro completo con documento", () => {
    expect(registerFormSchema.safeParse(valid).success).toBe(true);
  });

  it("exige el documento de identidad", () => {
    const { documentCountryIso2, documentType, documentNumber, ...withoutDocument } = valid;
    void documentCountryIso2;
    void documentType;
    void documentNumber;
    const result = registerFormSchema.safeParse(withoutDocument);
    expect(result.success).toBe(false);
    const fields = result.error?.issues.map((issue) => issue.path[0]);
    expect(fields).toEqual(
      expect.arrayContaining(["documentCountryIso2", "documentType", "documentNumber"]),
    );
  });

  it("rechaza un país que no sea ISO-2 en mayúsculas", () => {
    expect(registerFormSchema.safeParse({ ...valid, documentCountryIso2: "SLV" }).success).toBe(
      false,
    );
    expect(registerFormSchema.safeParse({ ...valid, documentCountryIso2: "sv" }).success).toBe(
      false,
    );
  });

  it("rechaza un tipo de documento fuera del enum del backend", () => {
    expect(registerFormSchema.safeParse({ ...valid, documentType: "VISA" }).success).toBe(false);
  });

  it("aplica la normalización del backend al número (mínimo 3 alfanuméricos, máximo 64)", () => {
    expect(registerFormSchema.safeParse({ ...valid, documentNumber: "1-2" }).success).toBe(false);
    expect(registerFormSchema.safeParse({ ...valid, documentNumber: "A-12" }).success).toBe(true);
    expect(
      registerFormSchema.safeParse({ ...valid, documentNumber: "9".repeat(65) }).success,
    ).toBe(false);
  });

  it("exige que las contraseñas coincidan y respeta los límites del DTO", () => {
    expect(registerFormSchema.safeParse({ ...valid, confirmPassword: "otra-clave" }).success).toBe(
      false,
    );
    expect(
      registerFormSchema.safeParse({ ...valid, password: "corta", confirmPassword: "corta" })
        .success,
    ).toBe(false);
  });

  it("admite contraseñas de hasta 128 caracteres y rechaza más (R-47)", () => {
    const max = "a".repeat(128);
    const tooLong = "a".repeat(129);
    expect(registerFormSchema.safeParse({ ...valid, password: max, confirmPassword: max }).success).toBe(
      true,
    );
    expect(
      registerFormSchema.safeParse({ ...valid, password: tooLong, confirmPassword: tooLong }).success,
    ).toBe(false);
    expect(loginFormSchema.safeParse({ email: valid.email, password: max }).success).toBe(true);
    expect(loginFormSchema.safeParse({ email: valid.email, password: tooLong }).success).toBe(false);
  });
});

describe("toRegisterInput", () => {
  it("construye el cuerpo de POST /auth/register con identityDocument", () => {
    const parsed = registerFormSchema.parse({ ...valid, documentNumber: "  01234567-8  " });
    expect(toRegisterInput(parsed)).toEqual({
      email: "maria@example.com",
      password: "S3cure-password",
      identityDocument: { countryIso2: "SV", type: "DUI", number: "01234567-8" },
    });
  });
});
