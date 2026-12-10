import { formatDay } from "@/lib/dates";
import { LONG_DATE_PATTERN } from "./components/order-format";

/**
 * «Siguiente paso» del comprador en el detalle del pedido: qué ocurre ahora y
 * si tiene que hacer algo. Solo presentación: refleja el estado que entrega la
 * API, no decide transiciones (la máquina de estados vive en el backend).
 *
 * Cada texto está contrastado con el backend (2026-12-10):
 * - Los viajeros ven los pedidos `PENDING_ASSIGNMENT` de su corredor sin
 *   importar el pago; el checkout solo se acepta desde `ASSIGNED`
 *   (`PAYABLE_STATUSES` en `payments.service.ts`).
 * - `EXPIRED` lo produce un proceso horario sobre pedidos `PENDING_ASSIGNMENT`
 *   cuyo `neededBy` ya pasó; sin `neededBy` el pedido no expira.
 * - Un viaje cancelado devuelve el pedido a `PENDING_ASSIGNMENT` sin tocar el
 *   pago (`returnToPending`): puede haber un pedido pendiente ya pagado.
 * - En el Flujo A compra el viajero (exige el pago, `409 PAYMENT_REQUIRED`); en
 *   B y C compra la Plataforma con el fondo que paga el comprador.
 * - A y B llegan a `READY_FOR_DELIVERY` cuando el viajero registra la entrega
 *   directa; C, cuando Operaciones recibe el paquete en el hub.
 * - `DELIVERED` pasa a `COMPLETED` al calificar o al vencer la ventana de
 *   calificación (`RATING_WINDOW_DAYS`, valor que la API no expone).
 * - Una disputa se resuelve retomando el estado previo o cancelando.
 * - `CANCELLED` o `EXPIRED` con el pago `PAID` pasan a `REFUND_DUE` (R-53 cubrió
 *   `EXPIRED` el 2026-12-10); el reembolso lo ejecuta Operaciones.
 */

export type BuyerPaymentStatus = "PENDING" | "PAID" | "FAILED" | "REFUND_DUE" | "REFUNDED";

export type BuyerNextStepAction = "pay" | "confirm-delivery" | "rate" | "repeat-order";

export interface BuyerNextStep {
  title: string;
  description: string;
  action?: BuyerNextStepAction;
}

export interface BuyerNextStepInput {
  status: string;
  /** `fulfillmentType` del pedido: `null` hasta que un viajero lo reclama. */
  flow: string | null;
  fulfillmentStatus: string | null;
  /** `null`: sin pago iniciado. */
  paymentStatus: BuyerPaymentStatus | null;
  /** Fecha límite (`YYYY-MM-DD` a medianoche UTC) o `null`. */
  neededBy: string | null;
}

const FLOW_A = "TRAVELER_PURCHASES_PRODUCT";
const FLOW_B = "BRINGO_PURCHASES_DIRECT_DELIVERY";
const FLOW_C = "BRINGO_PURCHASES_HUB_DELIVERY";

const NO_ACTION = "No requiere ninguna acción.";
const REPEAT_HINT = "Para solicitar el mismo producto, repite el pedido.";

/** El dinero entró a la Plataforma (aunque haya que devolverlo). */
export function isPaymentCollected(status: BuyerPaymentStatus | null): boolean {
  return status === "PAID" || status === "REFUND_DUE" || status === "REFUNDED";
}

function isDirectFlow(flow: string | null): boolean {
  return flow === FLOW_A || flow === FLOW_B;
}

function pendingAssignment({ neededBy, paymentStatus }: BuyerNextStepInput): BuyerNextStep {
  const expiry = neededBy
    ? `Si ningún viajero lo reclama antes del ${formatDay(neededBy, LONG_DATE_PATTERN)}, el pedido expira.`
    : "Sin fecha límite, el pedido no expira.";
  const availability = isPaymentCollected(paymentStatus)
    ? "El pedido volvió a estar disponible para los viajeros de la ruta y el pago registrado se mantiene."
    : "Disponible para los viajeros con viaje en la ruta; el pago se solicita cuando un viajero lo reclame.";
  return { title: "Asignación de viajero", description: `${availability} ${expiry}` };
}

function payment({ paymentStatus }: BuyerNextStepInput, beforePurchase: boolean): BuyerNextStep {
  const reason = beforePurchase
    ? "Paga el total estimado para que se realice la compra del producto."
    : "Paga el total estimado para continuar con el pedido.";
  const lead =
    paymentStatus === "FAILED"
      ? "El último intento de pago fue rechazado."
      : beforePurchase
        ? "Un viajero reclamó el pedido."
        : "El pago del pedido está pendiente.";
  return { title: "Pago del pedido", description: `${lead} ${reason}`, action: "pay" };
}

function purchase({ flow }: BuyerNextStepInput): BuyerNextStep {
  if (flow === FLOW_A) {
    return {
      title: "Compra del producto",
      description: `El viajero compra el producto y registra la compra. ${NO_ACTION}`,
    };
  }
  if (flow === FLOW_B || flow === FLOW_C) {
    return {
      title: "Compra del producto",
      description: `La Plataforma compra el producto y lo envía al viajero. ${NO_ACTION}`,
    };
  }
  return { title: "Compra del producto", description: `Compra del producto en curso. ${NO_ACTION}` };
}

function sourcing(input: BuyerNextStepInput): BuyerNextStep {
  switch (input.fulfillmentStatus) {
    case "PURCHASED":
      return input.flow === FLOW_A
        ? {
            title: "Recepción del producto",
            description: `El viajero compró el producto y registra su recepción antes del viaje. ${NO_ACTION}`,
          }
        : {
            title: "Envío al viajero",
            description: `La Plataforma compró el producto y registra la guía de envío al viajero. ${NO_ACTION}`,
          };
    case "TRACKING_REGISTERED":
      return {
        title: "Envío al viajero",
        description: `El producto está en camino a la dirección del viajero. ${NO_ACTION}`,
      };
    case "RECEIVED_BY_TRAVELER":
      return {
        title: "Inicio del viaje",
        description: "El viajero recibió el producto. El pedido pasa a «En camino» cuando inicie el viaje.",
      };
    default:
      return purchase(input);
  }
}

function inTransit({ flow }: BuyerNextStepInput): BuyerNextStep {
  if (flow === FLOW_C) {
    return {
      title: "Entrega en el punto de consolidación",
      description: `El viajero viaja con el producto y lo entrega en el punto de consolidación de la Plataforma. ${NO_ACTION}`,
    };
  }
  if (isDirectFlow(flow)) {
    return {
      title: "Entrega del producto",
      description:
        "El viajero viaja con el producto y lo entrega en la ciudad de entrega. Cuando registre la entrega, confírmala en esta página.",
    };
  }
  return {
    title: "Entrega del producto",
    description: `El viajero viaja con el producto hacia el país de destino. ${NO_ACTION}`,
  };
}

function readyForDelivery({ flow, fulfillmentStatus }: BuyerNextStepInput): BuyerNextStep {
  const step = { title: "Confirmación de entrega", action: "confirm-delivery" as const };
  if (flow === FLOW_C) {
    return {
      ...step,
      description:
        fulfillmentStatus === "DISPATCHED_TO_BUYER"
          ? "La Plataforma despachó el paquete. Confirma la entrega cuando lo recibas."
          : "El producto está en el punto de consolidación y la Plataforma coordina el envío. Confirma la entrega cuando recibas el paquete.",
    };
  }
  if (isDirectFlow(flow)) {
    return {
      ...step,
      description:
        "El viajero registró la entrega del paquete. Confirma la entrega si lo recibiste; si no, reporta un problema.",
    };
  }
  return { ...step, description: "Confirma la entrega cuando recibas el paquete." };
}

/**
 * Estado del dinero en un pedido cerrado sin entrega. `PAID` solo aparece en un
 * pedido que venció antes de la corrección de R-53 (o con el payout ya
 * ejecutado): ese caso lo resuelve soporte.
 */
function refundSentence(paymentStatus: BuyerPaymentStatus | null): string {
  switch (paymentStatus) {
    case "REFUND_DUE":
      return "Reembolso del pago en proceso. No requiere ninguna acción.";
    case "REFUNDED":
      return "El pago fue reembolsado.";
    case "PAID":
      return "Contacta a soporte para gestionar el reembolso del pago.";
    default:
      return "No se realizó ningún cobro.";
  }
}

function cancelled({ paymentStatus }: BuyerNextStepInput): BuyerNextStep {
  return {
    title: "Sin acciones pendientes",
    description: `${refundSentence(paymentStatus)} ${REPEAT_HINT}`,
    action: "repeat-order",
  };
}

function expired({ paymentStatus }: BuyerNextStepInput): BuyerNextStep {
  // Solo hay pago si el pedido volvió a pendiente tras un viaje cancelado.
  return {
    title: "Sin acciones pendientes",
    description: `Ningún viajero reclamó el pedido antes de la fecha límite. ${refundSentence(paymentStatus)}`,
    action: "repeat-order",
  };
}

export function buyerNextStep(input: BuyerNextStepInput): BuyerNextStep {
  const unpaid = !isPaymentCollected(input.paymentStatus);

  switch (input.status) {
    case "PENDING_ASSIGNMENT":
      return pendingAssignment(input);
    case "ASSIGNED":
      return unpaid ? payment(input, true) : purchase(input);
    case "SOURCING": {
      const beforePurchase = !input.fulfillmentStatus || input.fulfillmentStatus === "AWAITING_PURCHASE";
      return unpaid ? payment(input, beforePurchase) : sourcing(input);
    }
    case "IN_TRANSIT":
      return unpaid ? payment(input, false) : inTransit(input);
    case "READY_FOR_DELIVERY":
      return unpaid ? payment(input, false) : readyForDelivery(input);
    case "DELIVERED":
      return {
        title: "Calificación del pedido",
        description:
          "Califica la entrega del viajero de 1 a 5. Sin calificación, el pedido se completa al vencer el plazo de calificación.",
        action: "rate",
      };
    case "COMPLETED":
      return {
        title: "Sin acciones pendientes",
        description: `El pedido está completado. ${REPEAT_HINT}`,
        action: "repeat-order",
      };
    case "DISPUTED":
      return {
        title: "Revisión de la disputa",
        description: `La Plataforma revisa el problema reportado y resuelve si el pedido continúa o se cancela. ${NO_ACTION}`,
      };
    case "DELIVERY_FAILED":
      return {
        title: "Revisión de la entrega",
        description: "La entrega no se completó. La Plataforma revisa el pedido.",
      };
    case "CANCELLED":
      return cancelled(input);
    case "EXPIRED":
      return expired(input);
    default:
      return { title: "Estado del pedido", description: NO_ACTION };
  }
}
