import { apiPatch, apiPost } from "@/lib/api/client";
import { type AuthUser, authUserSchema } from "@/features/auth/schemas";

/** Cuerpo de `PATCH /users/me` (`UpdateProfileDto`). */
export interface UpdateProfileInput {
  firstName: string;
  phone: string;
}

/**
 * Perfil del usuario. La activación (idempotente en el backend) otorga el rol
 * BUYER/TRAVELER: tras activar, refrescar el usuario (los roles cambian).
 */
export const profilesApi = {
  activateBuyer(): Promise<{ id: string; userId: string }> {
    return apiPost("/users/me/buyer-profile");
  },
  activateTraveler(): Promise<{ id: string; userId: string }> {
    return apiPost("/users/me/traveler-profile");
  },
  /** Nombre y teléfono, requeridos para crear pedidos y publicar viajes. Devuelve el usuario. */
  async updateMe(input: UpdateProfileInput): Promise<AuthUser> {
    return authUserSchema.parse(await apiPatch<AuthUser>("/users/me", input));
  },
};
