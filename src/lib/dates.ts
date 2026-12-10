import { format } from "date-fns";
import { es } from "date-fns/locale";

/**
 * Fechas de día (llegada del viaje, fecha límite del pedido): la UI las envía
 * como `YYYY-MM-DD` y la API las guarda a medianoche UTC. Formatearlas en la
 * zona local mostraría el día anterior en América; se toma la fecha UTC.
 * No usar para instantes (creación, eventos): esos sí van en hora local.
 */
export function formatDay(iso: string, pattern = "d MMM yyyy"): string {
  const date = new Date(iso);
  const day = new Date(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate());
  return format(day, pattern, { locale: es });
}
