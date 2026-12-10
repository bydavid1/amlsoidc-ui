import { describe, expect, it } from "vitest";
import { buyerNextStep, type BuyerNextStepInput, isPaymentCollected } from "./next-step";

const FLOW_A = "TRAVELER_PURCHASES_PRODUCT";
const FLOW_B = "BRINGO_PURCHASES_DIRECT_DELIVERY";
const FLOW_C = "BRINGO_PURCHASES_HUB_DELIVERY";

function step(input: Partial<BuyerNextStepInput>) {
  return buyerNextStep({
    status: "PENDING_ASSIGNMENT",
    flow: null,
    fulfillmentStatus: null,
    paymentStatus: null,
    neededBy: null,
    ...input,
  });
}

describe("buyerNextStep: PENDING_ASSIGNMENT", () => {
  it("con fecha límite indica que expira si nadie lo reclama ANTES de esa fecha", () => {
    // neededBy es medianoche UTC del día elegido; el backend expira cuando neededBy < now.
    const result = step({ neededBy: "2026-12-24T00:00:00.000Z" });
    expect(result.title).toBe("Asignación de viajero");
    expect(result.description).toContain(
      "Si ningún viajero lo reclama antes del 24 de diciembre de 2026, el pedido expira.",
    );
    expect(result.description).not.toMatch(/expira el/);
    expect(result.action).toBeUndefined();
  });

  it("explica que el pago se solicita al reclamarlo (los viajeros ven pedidos sin pagar)", () => {
    const result = step({});
    expect(result.description).toContain("el pago se solicita cuando un viajero lo reclame");
    expect(result.description).toContain("Sin fecha límite, el pedido no expira.");
  });

  it("si ya hay pago (el viaje se canceló), indica que el pago se mantiene", () => {
    const result = step({ paymentStatus: "PAID" });
    expect(result.description).toContain("el pago registrado se mantiene");
    expect(result.description).not.toContain("el pago se solicita");
  });
});

describe("buyerNextStep: pago pendiente", () => {
  it("en ASSIGNED sin pago pide pagar para que se compre el producto", () => {
    for (const paymentStatus of [null, "PENDING"] as const) {
      const result = step({ status: "ASSIGNED", flow: FLOW_C, fulfillmentStatus: "AWAITING_PURCHASE", paymentStatus });
      expect(result).toEqual({
        title: "Pago del pedido",
        description:
          "Un viajero reclamó el pedido. Paga el total estimado para que se realice la compra del producto.",
        action: "pay",
      });
    }
  });

  it("con el último intento rechazado lo dice", () => {
    const result = step({ status: "ASSIGNED", flow: FLOW_A, paymentStatus: "FAILED" });
    expect(result.action).toBe("pay");
    expect(result.description).toMatch(/^El último intento de pago fue rechazado\./);
  });

  it("después de la compra (Flujos B/C sin pago) sigue pidiendo el pago", () => {
    const result = step({ status: "IN_TRANSIT", flow: FLOW_C, paymentStatus: "PENDING" });
    expect(result.action).toBe("pay");
    expect(result.description).toContain("El pago del pedido está pendiente.");
  });

  it("REFUND_DUE cuenta como cobrado (el dinero entró)", () => {
    expect(isPaymentCollected("REFUND_DUE")).toBe(true);
    expect(isPaymentCollected("FAILED")).toBe(false);
  });
});

describe("buyerNextStep: compra y envío por flujo", () => {
  it("Flujo A: compra el viajero", () => {
    const result = step({ status: "ASSIGNED", flow: FLOW_A, fulfillmentStatus: "AWAITING_PURCHASE", paymentStatus: "PAID" });
    expect(result.description).toMatch(/^El viajero compra el producto/);
    expect(result.action).toBeUndefined();
  });

  it("Flujos B y C: compra la Plataforma", () => {
    for (const flow of [FLOW_B, FLOW_C]) {
      const result = step({ status: "ASSIGNED", flow, fulfillmentStatus: "AWAITING_PURCHASE", paymentStatus: "PAID" });
      expect(result.description).toMatch(/^La Plataforma compra el producto/);
    }
  });

  it("SOURCING: comprado, guía registrada y en manos del viajero", () => {
    expect(step({ status: "SOURCING", flow: FLOW_A, fulfillmentStatus: "PURCHASED", paymentStatus: "PAID" }).title).toBe(
      "Recepción del producto",
    );
    expect(step({ status: "SOURCING", flow: FLOW_C, fulfillmentStatus: "PURCHASED", paymentStatus: "PAID" }).title).toBe(
      "Envío al viajero",
    );
    expect(
      step({ status: "SOURCING", flow: FLOW_B, fulfillmentStatus: "TRACKING_REGISTERED", paymentStatus: "PAID" }).title,
    ).toBe("Envío al viajero");
    expect(
      step({ status: "SOURCING", flow: FLOW_C, fulfillmentStatus: "RECEIVED_BY_TRAVELER", paymentStatus: "PAID" }).title,
    ).toBe("Inicio del viaje");
  });

  it("IN_TRANSIT: hub en C, entrega directa en A/B", () => {
    expect(step({ status: "IN_TRANSIT", flow: FLOW_C, paymentStatus: "PAID" }).title).toBe(
      "Entrega en el punto de consolidación",
    );
    const direct = step({ status: "IN_TRANSIT", flow: FLOW_B, paymentStatus: "PAID" });
    expect(direct.title).toBe("Entrega del producto");
    expect(direct.description).toContain("Cuando registre la entrega, confírmala en esta página.");
  });
});

describe("buyerNextStep: entrega y cierre", () => {
  it("READY_FOR_DELIVERY: la acción es confirmar la entrega", () => {
    const hub = step({ status: "READY_FOR_DELIVERY", flow: FLOW_C, fulfillmentStatus: "HUB_RECEIVED_BY_BRINGO", paymentStatus: "PAID" });
    expect(hub.action).toBe("confirm-delivery");
    expect(hub.description).toContain("punto de consolidación");

    const dispatched = step({ status: "READY_FOR_DELIVERY", flow: FLOW_C, fulfillmentStatus: "DISPATCHED_TO_BUYER", paymentStatus: "PAID" });
    expect(dispatched.description).toBe("La Plataforma despachó el paquete. Confirma la entrega cuando lo recibas.");

    const direct = step({ status: "READY_FOR_DELIVERY", flow: FLOW_A, fulfillmentStatus: "RECEIVED_BY_TRAVELER", paymentStatus: "PAID" });
    expect(direct.action).toBe("confirm-delivery");
    expect(direct.description).toContain("si no, reporta un problema");
  });

  it("DELIVERED: la acción es calificar", () => {
    const result = step({ status: "DELIVERED", flow: FLOW_C, paymentStatus: "PAID" });
    expect(result.action).toBe("rate");
    expect(result.description).toContain("al vencer el plazo de calificación");
  });

  it("COMPLETED ofrece repetir el pedido", () => {
    expect(step({ status: "COMPLETED", paymentStatus: "PAID" }).action).toBe("repeat-order");
  });

  it("CANCELLED: repetir pedido y estado del cobro", () => {
    const refundDue = step({ status: "CANCELLED", paymentStatus: "REFUND_DUE" });
    expect(refundDue.action).toBe("repeat-order");
    expect(refundDue.description).toBe(
      "Reembolso del pago en proceso. No requiere ninguna acción. Para solicitar el mismo producto, repite el pedido.",
    );

    const noCharge = step({ status: "CANCELLED", paymentStatus: null });
    expect(noCharge.description).toContain("No se realizó ningún cobro.");

    const refunded = step({ status: "CANCELLED", paymentStatus: "REFUNDED" });
    expect(refunded.description).toBe("El pago fue reembolsado. Para solicitar el mismo producto, repite el pedido.");
  });

  it("EXPIRED: repetir pedido; sin cobro salvo pedido devuelto a pendiente", () => {
    const result = step({ status: "EXPIRED", neededBy: "2026-12-01T00:00:00.000Z" });
    expect(result.action).toBe("repeat-order");
    expect(result.description).toBe(
      "Ningún viajero reclamó el pedido antes de la fecha límite. No se realizó ningún cobro.",
    );
    // R-53: el backend pasa a REFUND_DUE al vencer un pedido pagado
    expect(step({ status: "EXPIRED", paymentStatus: "REFUND_DUE" }).description).toContain(
      "Reembolso del pago en proceso.",
    );
    expect(step({ status: "EXPIRED", paymentStatus: "REFUNDED" }).description).toContain(
      "El pago fue reembolsado.",
    );
    // pedido vencido antes de la corrección: lo resuelve soporte
    expect(step({ status: "EXPIRED", paymentStatus: "PAID" }).description).toContain("Contacta a soporte");
  });

  it("DISPUTED: sin acción, la Plataforma resuelve", () => {
    const result = step({ status: "DISPUTED", flow: FLOW_C, paymentStatus: "PAID" });
    expect(result.title).toBe("Revisión de la disputa");
    expect(result.action).toBeUndefined();
  });

  it("estado desconocido: texto neutro, sin acción", () => {
    expect(step({ status: "ALGO_NUEVO" })).toEqual({ title: "Estado del pedido", description: "No requiere ninguna acción." });
  });
});
