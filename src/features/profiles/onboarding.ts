/**
 * Reglas de presentación del onboarding (sin React): qué perfil se preselecciona
 * según `?next=` y a dónde se redirige al terminar. No decide permisos: el
 * backend otorga el rol al activar el perfil (operación idempotente).
 */

export type ProfileKind = "BUYER" | "TRAVELER";

/** Orden de las tarjetas y de activación. */
export const PROFILE_ORDER: readonly ProfileKind[] = ["BUYER", "TRAVELER"];

/** Inicio de cada espacio. */
export const PROFILE_HOME: Record<ProfileKind, string> = {
  BUYER: "/comprar",
  TRAVELER: "/viajar",
};

function matchesSection(path: string, section: string): boolean {
  return path === section || path.startsWith(`${section}/`) || path.startsWith(`${section}?`);
}

/** Perfil que exige una ruta del espacio de usuario; `null` si no exige ninguno. */
export function requiredProfileFor(path: string): ProfileKind | null {
  if (matchesSection(path, "/comprar")) return "BUYER";
  if (matchesSection(path, "/viajar") || matchesSection(path, "/verificacion")) return "TRAVELER";
  return null;
}

/** Preselección según `next` (ya saneado). Los perfiles activos se excluyen. */
export function initialProfileSelection(next: string | null, activeRoles: readonly string[]): ProfileKind[] {
  const required = next ? requiredProfileFor(next) : null;
  return required && !activeRoles.includes(required) ? [required] : [];
}

/** Perfiles seleccionados que hay que activar, en el orden de las tarjetas. */
export function profilesToActivate(selected: readonly ProfileKind[], activeRoles: readonly string[]): ProfileKind[] {
  return PROFILE_ORDER.filter((kind) => selected.includes(kind) && !activeRoles.includes(kind));
}

/**
 * Destino al pulsar «Continuar»:
 * 1. `next`, si el usuario ya tiene el perfil que esa ruta exige (o no exige ninguno);
 * 2. si no, el inicio del primer perfil seleccionado (o, sin selección nueva, del primero activo).
 */
export function onboardingRedirect({
  next,
  roles,
  selected,
}: {
  next: string | null;
  /** Roles del usuario después de activar. */
  roles: readonly string[];
  selected: readonly ProfileKind[];
}): string {
  if (next) {
    const required = requiredProfileFor(next);
    if (!required || roles.includes(required)) return next;
  }
  const first =
    PROFILE_ORDER.find((kind) => selected.includes(kind) && roles.includes(kind)) ??
    PROFILE_ORDER.find((kind) => roles.includes(kind));
  return first ? PROFILE_HOME[first] : PROFILE_HOME.BUYER;
}
