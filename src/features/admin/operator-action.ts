/**
 * Acción que le toca a Operaciones en un pedido de los flujos B y C. Solo
 * presentación: espejo de `hasPendingOperatorAction` y `purchaseIsNext` en
 * `admin-query.service.ts` del backend, que es la autoridad.
 *
 * Desde el 2026-12-10 la API devuelve `servicePaid` en cada pedido. La compra
 * exige el servicio pagado (`409 PAYMENT_REQUIRED`, R-52): sin pago, el pedido
 * espera al comprador y no hay acción de Operaciones. Si el campo falta (API
 * anterior), la compra se sigue ofreciendo y el 409 avisa.
 */

export type OperatorActionKind =
  | "REGISTER_PROCUREMENT"
  | "REGISTER_TRACKING"
  | "CONFIRM_HUB_RECEPTION"
  | "DISPATCH_TO_BUYER";

export interface OperatorActionInput {
  flowType: string;
  status: string;
  fulfillmentStatus: string | null;
  servicePaid?: boolean;
}

const FLOW_B = "BRINGO_PURCHASES_DIRECT_DELIVERY";
const FLOW_C = "BRINGO_PURCHASES_HUB_DELIVERY";

function isFlowBOrC(flowType: string): boolean {
  return flowType === FLOW_B || flowType === FLOW_C;
}

function inSourcingWindow(status: string): boolean {
  return status === "ASSIGNED" || status === "SOURCING";
}

function purchaseIsNext(order: OperatorActionInput): boolean {
  return (
    isFlowBOrC(order.flowType) &&
    inSourcingWindow(order.status) &&
    order.fulfillmentStatus === "AWAITING_PURCHASE"
  );
}

/** La compra es el siguiente paso, pero el comprador todavía no pagó. */
export function awaitingBuyerPayment(order: OperatorActionInput): boolean {
  return purchaseIsNext(order) && order.servicePaid === false;
}

export function operatorAction(order: OperatorActionInput): OperatorActionKind | null {
  if (purchaseIsNext(order)) {
    return order.servicePaid === false ? null : "REGISTER_PROCUREMENT";
  }
  if (
    isFlowBOrC(order.flowType) &&
    inSourcingWindow(order.status) &&
    order.fulfillmentStatus === "PURCHASED"
  ) {
    return "REGISTER_TRACKING";
  }
  if (
    order.flowType === FLOW_C &&
    order.status === "IN_TRANSIT" &&
    order.fulfillmentStatus === "RECEIVED_BY_TRAVELER"
  ) {
    return "CONFIRM_HUB_RECEPTION";
  }
  if (
    order.flowType === FLOW_C &&
    order.status === "READY_FOR_DELIVERY" &&
    order.fulfillmentStatus === "HUB_RECEIVED_BY_BRINGO"
  ) {
    return "DISPATCH_TO_BUYER";
  }
  return null;
}
