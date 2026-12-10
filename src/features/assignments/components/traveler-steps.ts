import { FLOW_STEPS, flowStepIndex, type FlowType } from "@/components/status/flow-steps";
import type { OrderStatus } from "@/components/status/order-status";

/**
 * Pasos del encargo vistos por el viajero. Reutiliza las claves y la posición
 * de `FLOW_STEPS`/`flowStepIndex` (espejo de la máquina de estados del
 * backend) y solo cambia el texto: aquí no se decide ninguna transición.
 * Se omite el primer paso ("buscando viajero"): el encargo ya está reclamado.
 */
const TRAVELER_STEP_LABELS: Record<FlowType, Record<string, string>> = {
  // Flujo A: compra el viajero con su dinero y entrega directo al comprador
  TRAVELER_PURCHASES_PRODUCT: {
    AWAITING_PURCHASE: "Compra",
    PURCHASED: "Producto comprado",
    IN_TRANSIT: "En tránsito",
    DELIVERED: "Entregado",
  },
  // Flujo B: compra Operaciones, el producto llega al viajero y este entrega directo
  BRINGO_PURCHASES_DIRECT_DELIVERY: {
    AWAITING_PURCHASE: "Compra",
    PURCHASED: "Envío al viajero",
    RECEIVED_BY_TRAVELER: "Producto recibido",
    IN_TRANSIT: "En tránsito",
    DELIVERED: "Entregado",
  },
  // Flujo C (hub): como B, pero el viajero entrega en el punto de recepción
  BRINGO_PURCHASES_HUB_DELIVERY: {
    AWAITING_PURCHASE: "Compra",
    PURCHASED: "Envío al viajero",
    RECEIVED_BY_TRAVELER: "Producto recibido",
    IN_TRANSIT: "En tránsito",
    HUB_RECEIVED_BY_BRINGO: "Punto de recepción",
    DISPATCHED_TO_BUYER: "Envío al comprador",
    DELIVERED: "Entregado",
  },
};

export interface TravelerProgress {
  steps: string[];
  /** Índice del paso en curso dentro de `steps`. */
  current: number;
  /** Todos los pasos completados (entregado). */
  complete: boolean;
}

function isFlowType(value: string): value is FlowType {
  return value in FLOW_STEPS;
}

/** Progreso del encargo; `null` si el flujo es desconocido o el estado es terminal/excepción. */
export function travelerProgress(assignment: {
  flowType: string;
  orderStatus: string;
  fulfillmentStatus: string | null;
}): TravelerProgress | null {
  if (!isFlowType(assignment.flowType)) return null;
  const flow = assignment.flowType;
  const index = flowStepIndex(flow, assignment.orderStatus as OrderStatus, assignment.fulfillmentStatus);
  if (index < 0) return null;

  const keys = FLOW_STEPS[flow].slice(1).map((step) => step.key);
  return {
    steps: keys.map((key) => TRAVELER_STEP_LABELS[flow][key] ?? key),
    current: Math.max(index - 1, 0),
    complete: index === FLOW_STEPS[flow].length - 1,
  };
}
