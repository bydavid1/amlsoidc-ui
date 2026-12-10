import { format } from "date-fns";
import { es } from "date-fns/locale";
import { teamRoleLabel } from "@/features/admin/roles";

/**
 * Formato común de la consola de operación. Solo presentación: no decide
 * nada del negocio ni de los permisos.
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
export function formatDate(iso: string): string {
  return format(new Date(iso), "d MMM yyyy", { locale: es });
}

/** Fecha y hora: `10 dic 2026, 4:41 p. m.`. */
export function formatDateTime(iso: string): string {
  return format(new Date(iso), "d MMM yyyy, h:mm a", { locale: es });
}

const FLOW_UI: Record<string, { code: string; name: string; description: string }> = {
  TRAVELER_PURCHASES_PRODUCT: {
    code: "A",
    name: "Compra del viajero",
    description: "El viajero compra el producto y lo entrega al comprador.",
  },
  BRINGO_PURCHASES_DIRECT_DELIVERY: {
    code: "B",
    name: "Entrega directa",
    description: "Operaciones compra; el viajero recibe el producto y lo entrega al comprador.",
  },
  BRINGO_PURCHASES_HUB_DELIVERY: {
    code: "C",
    name: "Entrega por hub",
    description: "Operaciones compra; el viajero entrega en el hub y Operaciones despacha al comprador.",
  },
};

/** Letra del flujo (`A`, `B`, `C`); el valor crudo si no es conocido. */
export function flowCode(flowType: string): string {
  return FLOW_UI[flowType]?.code ?? flowType;
}

/** Nombre corto del flujo (`Entrega por hub`). */
export function flowName(flowType: string): string {
  return FLOW_UI[flowType]?.name ?? flowType;
}

/** Etiqueta completa: `Flujo C · Entrega por hub`. */
export function flowLabel(flowType: string): string {
  const flow = FLOW_UI[flowType];
  return flow ? `Flujo ${flow.code} · ${flow.name}` : flowType;
}

/** Ruta física del flujo en una frase. */
export function flowDescription(flowType: string): string | null {
  return FLOW_UI[flowType]?.description ?? null;
}

const CUSTOMER_ROLE_LABELS: Record<string, string> = {
  BUYER: "Comprador",
  TRAVELER: "Viajero",
};

/** Rol de cliente o de equipo en texto. */
export function roleLabel(role: string): string {
  return CUSTOMER_ROLE_LABELS[role] ?? teamRoleLabel(role);
}

/** Nombre visible de una persona: nombre o, si no hay, correo. */
export function personLabel(firstName: string | null | undefined, email: string): string {
  return firstName?.trim() ? firstName : email;
}
