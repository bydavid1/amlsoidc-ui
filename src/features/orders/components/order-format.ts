import { format } from "date-fns";
import { es } from "date-fns/locale";
import { Container, Package, ShoppingBag, type LucideIcon } from "lucide-react";
import { SIZE_UI, type SizeCategory } from "../schemas";

/**
 * Presentación común de pedidos (listado, detalle, productos recomendados).
 * Solo formato: no decide nada del negocio.
 */

const moneyFormatters = new Map<string, Intl.NumberFormat>();

/** Importe con símbolo y separador de miles: `$1,180.54`. */
export function formatMoney(amount: number, currency = "USD"): string {
  let formatter = moneyFormatters.get(currency);
  if (!formatter) {
    try {
      formatter = new Intl.NumberFormat("en-US", {
        style: "currency",
        currency,
        minimumFractionDigits: 2,
        maximumFractionDigits: 2,
      });
    } catch {
      // Código de moneda no reconocido: cifra sin símbolo.
      formatter = new Intl.NumberFormat("en-US", {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2,
      });
    }
    moneyFormatters.set(currency, formatter);
  }
  return formatter.format(amount);
}

/** Fecha corta: `10 dic 2026`. */
export function formatShortDate(iso: string): string {
  return format(new Date(iso), "d MMM yyyy", { locale: es });
}

/** Patrón de fecha larga: `10 de diciembre de 2026`. */
export const LONG_DATE_PATTERN = "d 'de' MMMM 'de' yyyy";

/**
 * Instante en fecha larga y hora local (creación, eventos). Para fechas de día
 * (`neededBy`) usa `formatDay(iso, LONG_DATE_PATTERN)` de `@/lib/dates`.
 */
export function formatLongDate(iso: string): string {
  return format(new Date(iso), LONG_DATE_PATTERN, { locale: es });
}

/** Formas distintas a 20px: bolsa (pequeño), caja (mediano), contenedor (grande). */
const SIZE_ICONS: Record<SizeCategory, LucideIcon> = {
  SMALL: ShoppingBag,
  MEDIUM: Package,
  LARGE: Container,
};

function isSizeCategory(value: string): value is SizeCategory {
  return value === "SMALL" || value === "MEDIUM" || value === "LARGE";
}

/** Icono por tamaño del paquete; `Package` si el valor no es conocido. */
export function sizeIcon(size: string): LucideIcon {
  return isSizeCategory(size) ? SIZE_ICONS[size] : Package;
}

/** Etiqueta del tamaño (`Pequeño`, `Mediano`, `Grande`); el valor crudo si no es conocido. */
export function sizeLabel(size: string): string {
  return isSizeCategory(size) ? SIZE_UI[size].label : size;
}

/** Estado que se muestra en listados: durante `SOURCING`, el sub-estado del Fulfillment. */
export function listDisplayStatus(status: string, fulfillmentStatus: string | null): string {
  return status === "SOURCING" && fulfillmentStatus ? fulfillmentStatus : status;
}

/** Dominio de la tienda a partir del enlace del producto (`amazon.com`). */
export function storeHost(url: string): string | null {
  try {
    return new URL(url).hostname.replace(/^www\./, "");
  } catch {
    return null;
  }
}
