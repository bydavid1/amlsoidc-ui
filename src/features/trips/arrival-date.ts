import { format } from "date-fns";
import { es } from "date-fns/locale";

/**
 * Fecha de llegada del viaje. El campo es un `<input type="date">` (`yyyy-MM-dd`)
 * y la UI envía la medianoche UTC de ese día, igual que la fecha límite del
 * pedido (la compatibilidad compara ambos instantes).
 *
 * Regla del backend (`Trip.create`, `trip.entity.ts`; el DTO añade `@MinDate`
 * con el mismo efecto): rechaza con `TRIP_ARRIVAL_IN_PAST` si
 * `arrivalDate.getTime() <= now`. Se replica tal cual para no permitir una fecha
 * que luego devuelva 422. Consecuencias en El Salvador (UTC−6): «hoy» nunca es
 * válido y, desde las 18:00 locales, «mañana» tampoco, porque su medianoche UTC
 * ya pasó.
 */
const DATE_PATTERN = /^\d{4}-\d{2}-\d{2}$/;

/** Instante que se envía a la API: medianoche UTC del día elegido. */
export function arrivalDateToIso(value: string): string {
  return `${value}T00:00:00.000Z`;
}

/** `true` si la API aceptará la fecha: su medianoche UTC es posterior a `now`. */
export function isAcceptedArrivalDate(value: string, now: Date = new Date()): boolean {
  if (!DATE_PATTERN.test(value)) return false;
  const instant = Date.parse(`${value}T00:00:00Z`);
  return Number.isFinite(instant) && instant > now.getTime();
}

/** Primera fecha que cumple la regla (para el atributo `min` del campo): el día UTC siguiente. */
export function minArrivalDate(now: Date = new Date()): string {
  const next = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate() + 1));
  return next.toISOString().slice(0, 10);
}

/** Fecha de calendario local en `yyyy-MM-dd`. */
export function localDateString(date: Date): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

function addDays(value: string, days: number): string {
  const [year, month, day] = value.split("-").map(Number);
  return new Date(Date.UTC(year, month - 1, day + days)).toISOString().slice(0, 10);
}

function formatDateString(value: string): string {
  const [year, month, day] = value.split("-").map(Number);
  return format(new Date(year, month - 1, day), "d MMM yyyy", { locale: es });
}

/**
 * Mensaje de error del campo o `null` si la fecha es válida. Si la primera
 * fecha válida es «mañana» local, basta con decir que debe ser posterior a hoy;
 * si no (UTC−6 desde las 18:00), se indica la primera fecha admitida.
 * `localToday` es inyectable para probar otras zonas horarias.
 */
export function arrivalDateError(
  value: string,
  now: Date = new Date(),
  localToday: string = localDateString(now),
): string | null {
  if (!value) return "Indica la fecha de llegada";
  if (!DATE_PATTERN.test(value)) return "Fecha no válida";
  if (isAcceptedArrivalDate(value, now)) return null;
  const min = minArrivalDate(now);
  if (min === addDays(localToday, 1)) return "La fecha de llegada debe ser posterior a hoy.";
  return `La fecha de llegada debe ser el ${formatDateString(min)} o posterior.`;
}
