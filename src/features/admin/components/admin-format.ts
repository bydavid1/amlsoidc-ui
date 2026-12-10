import { format } from "date-fns";
import { es } from "date-fns/locale";
import { statusLabel, statusTextClass } from "@/components/status/order-status";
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

/**
 * Pasos que solo calcula `GET /admin/orders` (`flowStep`) y que no son un
 * estado del pedido ni del sub-flujo: sin esto se verían en crudo.
 */
const ADMIN_FLOW_STEPS: Record<string, { label: string; toneOf: string }> = {
  IN_TRANSIT_TO_HUB: { label: "En camino al hub", toneOf: "IN_TRANSIT" },
  BUYER_CONFIRMED_DELIVERY: { label: "Entrega confirmada por el comprador", toneOf: "DELIVERED" },
  ORDER_COMPLETED: { label: "Completado", toneOf: "COMPLETED" },
};

/** Etiqueta del paso actual del pedido en la consola. */
export function flowStepLabel(step: string): string {
  return ADMIN_FLOW_STEPS[step]?.label ?? statusLabel(step);
}

/** Clase de color (solo texto) del paso, con el tono del estado equivalente. */
export function flowStepTextClass(step: string): string {
  return statusTextClass(ADMIN_FLOW_STEPS[step]?.toneOf ?? step);
}

/** Estados de excepción del backbone: mandan sobre el sub-flujo, que queda congelado. */
const EXCEPTION_STATUSES = new Set(["CANCELLED", "DISPUTED", "EXPIRED", "DELIVERY_FAILED"]);

/**
 * Estado que se muestra en la insignia de un pedido de la consola. El sub-flujo
 * no se mueve al cancelar o disputar: un pedido cancelado conserva
 * `AWAITING_PURCHASE` y, sin esta regla, se veía como «Compra pendiente».
 */
export function orderBadgeStatus(status: string, fulfillmentStatus: string | null): string {
  if (EXCEPTION_STATUSES.has(status)) return status;
  return fulfillmentStatus ?? status;
}

/** Paso para filtrar y mostrar en la cola: un estado de excepción manda sobre `flowStep`. */
export function orderStep(status: string, flowStep: string): string {
  return EXCEPTION_STATUSES.has(status) ? status : flowStep;
}
