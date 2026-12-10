import { describe, expect, it } from "vitest";
import { awaitingBuyerPayment, operatorAction } from "./operator-action";

const A = "TRAVELER_PURCHASES_PRODUCT";
const B = "BRINGO_PURCHASES_DIRECT_DELIVERY";
const C = "BRINGO_PURCHASES_HUB_DELIVERY";

const order = (
  flowType: string,
  status: string,
  fulfillmentStatus: string | null,
  servicePaid?: boolean,
) => ({ flowType, status, fulfillmentStatus, servicePaid });

describe("operatorAction", () => {
  it("ofrece registrar la compra solo con el servicio pagado (R-52)", () => {
    expect(operatorAction(order(C, "ASSIGNED", "AWAITING_PURCHASE", true))).toBe("REGISTER_PROCUREMENT");
    expect(operatorAction(order(B, "SOURCING", "AWAITING_PURCHASE", true))).toBe("REGISTER_PROCUREMENT");
    expect(operatorAction(order(C, "ASSIGNED", "AWAITING_PURCHASE", false))).toBeNull();
  });

  it("sin servicePaid (API anterior) sigue ofreciendo la compra", () => {
    expect(operatorAction(order(C, "ASSIGNED", "AWAITING_PURCHASE"))).toBe("REGISTER_PROCUREMENT");
  });

  it("guía, recepción en hub y despacho", () => {
    expect(operatorAction(order(B, "SOURCING", "PURCHASED", true))).toBe("REGISTER_TRACKING");
    expect(operatorAction(order(C, "IN_TRANSIT", "RECEIVED_BY_TRAVELER", true))).toBe("CONFIRM_HUB_RECEPTION");
    expect(operatorAction(order(C, "READY_FOR_DELIVERY", "HUB_RECEIVED_BY_BRINGO", true))).toBe(
      "DISPATCH_TO_BUYER",
    );
  });

  it("sin acción en el Flujo A, en excepción o fuera de la ventana", () => {
    expect(operatorAction(order(A, "ASSIGNED", "AWAITING_PURCHASE", true))).toBeNull();
    expect(operatorAction(order(C, "CANCELLED", "AWAITING_PURCHASE", true))).toBeNull();
    expect(operatorAction(order(B, "IN_TRANSIT", "RECEIVED_BY_TRAVELER", true))).toBeNull();
    expect(operatorAction(order(C, "PENDING_ASSIGNMENT", null))).toBeNull();
  });
});

describe("awaitingBuyerPayment", () => {
  it("solo cuando la compra es el siguiente paso y el pago falta", () => {
    expect(awaitingBuyerPayment(order(C, "ASSIGNED", "AWAITING_PURCHASE", false))).toBe(true);
    expect(awaitingBuyerPayment(order(C, "ASSIGNED", "AWAITING_PURCHASE", true))).toBe(false);
    expect(awaitingBuyerPayment(order(C, "ASSIGNED", "AWAITING_PURCHASE"))).toBe(false);
    expect(awaitingBuyerPayment(order(C, "CANCELLED", "AWAITING_PURCHASE", false))).toBe(false);
  });
});
