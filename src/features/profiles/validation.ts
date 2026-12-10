import type { ValidationDetail } from "@/lib/api/types";

/**
 * `VALIDATION_ERROR` de `PATCH /users/me` → errores por campo del formulario de
 * perfil. La API responde con mensajes de class-validator en inglés; se usa el
 * mensaje en español de cada campo, con las reglas de `UpdateProfileDto`.
 */
export type ProfileField = "firstName" | "phone";

const FIELD_MESSAGES: Record<string, { field: ProfileField; message: string }> = {
  firstName: { field: "firstName", message: "El nombre debe tener entre 2 y 60 caracteres." },
  phone: { field: "phone", message: "Teléfono no válido. Formato: +503 7777 8888" },
};

export function mapProfileValidationErrors(
  details: readonly ValidationDetail[],
): Array<{ field: ProfileField; message: string }> {
  const mapped: Array<{ field: ProfileField; message: string }> = [];
  for (const detail of details) {
    const entry = FIELD_MESSAGES[detail.field];
    if (entry && !mapped.some((m) => m.field === entry.field)) mapped.push(entry);
  }
  return mapped;
}
