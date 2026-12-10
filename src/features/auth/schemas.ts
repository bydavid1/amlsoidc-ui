import { z } from "zod";
import {
  IDENTITY_DOCUMENT_TYPES,
  IdentityDocumentType,
  normalizeDocumentNumber,
} from "@/features/kyc/document-types";

/** Vista del usuario autenticado tal como la entrega la API (/auth/me). */
export const authUserSchema = z.object({
  id: z.string(),
  email: z.string(),
  roles: z.array(
    z.enum(["BUYER", "TRAVELER", "ADMIN", "OPS_AGENT", "SOPORTE_DISPUTAS", "RIESGO_LEGAL"]),
  ),
  status: z.enum(["ACTIVE", "SUSPENDED"]),
  firstName: z.string().nullable().optional().default(null),
  phone: z.string().nullable().optional().default(null),
  hasCompleteProfile: z.boolean().optional().default(false),
});
export type AuthUser = z.infer<typeof authUserSchema>;
export type Role = AuthUser["roles"][number];

export const authPayloadSchema = z.object({
  user: authUserSchema,
  accessToken: z.string(),
  refreshToken: z.string(),
});
export type AuthPayload = z.infer<typeof authPayloadSchema>;

/** Límite de contraseña de RegisterDto y LoginDto (R-47: 128, antes 72). */
export const PASSWORD_MAX_LENGTH = 128;

/**
 * Mismas reglas que los DTOs del backend (RegisterDto / IdentityDocumentDto / LoginDto).
 * El documento de identidad es obligatorio al registrarse: la API solo guarda su hash.
 */
export const registerFormSchema = z
  .object({
    email: z.email("Ingresa un correo válido"),
    password: z
      .string()
      .min(8, "Mínimo 8 caracteres")
      .max(PASSWORD_MAX_LENGTH, `Máximo ${PASSWORD_MAX_LENGTH} caracteres`),
    confirmPassword: z.string(),
    documentCountryIso2: z
      .string()
      .regex(/^[A-Z]{2}$/, "Selecciona el país del documento"),
    documentType: z.enum(IDENTITY_DOCUMENT_TYPES, "Selecciona el tipo de documento"),
    documentNumber: z
      .string()
      .trim()
      .max(64, "Máximo 64 caracteres")
      .refine((value) => normalizeDocumentNumber(value).length >= 3, {
        message: "Mínimo 3 caracteres alfanuméricos",
      }),
  })
  .refine((data) => data.password === data.confirmPassword, {
    message: "Las contraseñas no coinciden",
    path: ["confirmPassword"],
  });
export type RegisterFormValues = z.infer<typeof registerFormSchema>;

/** Cuerpo de `POST /auth/register`. */
export interface RegisterInput {
  email: string;
  password: string;
  identityDocument: { countryIso2: string; type: IdentityDocumentType; number: string };
}

export function toRegisterInput(values: RegisterFormValues): RegisterInput {
  return {
    email: values.email.trim(),
    password: values.password,
    identityDocument: {
      countryIso2: values.documentCountryIso2,
      type: values.documentType,
      number: values.documentNumber.trim(),
    },
  };
}

export const loginFormSchema = z.object({
  email: z.email("Ingresa un correo válido"),
  password: z
    .string()
    .min(1, "Ingresa tu contraseña")
    .max(PASSWORD_MAX_LENGTH, `Máximo ${PASSWORD_MAX_LENGTH} caracteres`),
});
export type LoginFormValues = z.infer<typeof loginFormSchema>;
