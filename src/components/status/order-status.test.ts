import { describe, expect, it } from "vitest";
import {
  buyerActions,
  HAPPY_PATH_STEPS,
  happyPathIndex,
  OrderStatus,
  statusLabel,
} from "./order-status";

/**
 * `order-status.ts` es un ESPEJO de las invariantes del agregado `Order` del
 * backend (amlsoidc/src/modules/orders/domain/entities/order.entity.ts). Estas
 * pruebas fijan el espejo para que una divergencia no pase en silencio.
 */
describe("happyPathIndex", () => {
  it("ubica cada estado del backbone en su paso del flujo feliz", () => {
    const cases: [OrderStatus, string | null, number][] = [
      ["PENDING_ASSIGNMENT", null, 0],
      ["ASSIGNED", "AWAITING_PURCHASE", 1],
      ["IN_TRANSIT", "RECEIVED_BY_TRAVELER", 4],
      ["READY_FOR_DELIVERY", "HUB_RECEIVED_BY_BRINGO", 5],
      ["DELIVERED", null, 6],
      ["COMPLETED", null, 7],
    ];
    for (const [status, fulfillment, expected] of cases) {
      expect(happyPathIndex(status, fulfillment)).toBe(expected);
    }
  });

  it("durante SOURCING avanza según el sub-flujo", () => {
    expect(happyPathIndex("SOURCING", "AWAITING_PURCHASE")).toBe(1);
    expect(happyPathIndex("SOURCING", "PURCHASED")).toBe(2);
    expect(happyPathIndex("SOURCING", "TRACKING_REGISTERED")).toBe(2);
    expect(happyPathIndex("SOURCING", "RECEIVED_BY_TRAVELER")).toBe(3);
    expect(happyPathIndex("SOURCING", "HUB_RECEIVED_BY_BRINGO")).toBe(5);
    expect(happyPathIndex("SOURCING", null)).toBe(1);
  });

  it("devuelve -1 para estados terminales o de excepción", () => {
    for (const status of ["CANCELLED", "EXPIRED", "DISPUTED", "DELIVERY_FAILED"] as const) {
      expect(happyPathIndex(status, null)).toBe(-1);
    }
  });

  it("todos los índices caen dentro de los pasos definidos", () => {
    const statuses: OrderStatus[] = [
      "PENDING_ASSIGNMENT",
      "ASSIGNED",
      "SOURCING",
      "IN_TRANSIT",
      "READY_FOR_DELIVERY",
      "DELIVERED",
      "COMPLETED",
    ];
    for (const status of statuses) {
      const index = happyPathIndex(status, null);
      expect(index).toBeGreaterThanOrEqual(0);
      expect(index).toBeLessThan(HAPPY_PATH_STEPS.length);
    }
  });
});

describe("buyerActions", () => {
  it("cancelar: siempre en PENDING_ASSIGNMENT; con asignación solo antes de la compra", () => {
    expect(buyerActions.canCancel("PENDING_ASSIGNMENT", null)).toBe(true);
    expect(buyerActions.canCancel("ASSIGNED", "AWAITING_PURCHASE")).toBe(true);
    expect(buyerActions.canCancel("SOURCING", "AWAITING_PURCHASE")).toBe(true);
    expect(buyerActions.canCancel("SOURCING", "PURCHASED")).toBe(false);
    expect(buyerActions.canCancel("IN_TRANSIT", "RECEIVED_BY_TRAVELER")).toBe(false);
    expect(buyerActions.canCancel("EXPIRED", null)).toBe(false);
  });

  it("confirmar entrega solo en READY_FOR_DELIVERY", () => {
    expect(buyerActions.canConfirmDelivery("READY_FOR_DELIVERY")).toBe(true);
    expect(buyerActions.canConfirmDelivery("IN_TRANSIT")).toBe(false);
    expect(buyerActions.canConfirmDelivery("DELIVERED")).toBe(false);
  });

  it("calificar solo en DELIVERED (la calificación cierra el pedido)", () => {
    expect(buyerActions.canRate("DELIVERED")).toBe(true);
    expect(buyerActions.canRate("COMPLETED")).toBe(false);
    expect(buyerActions.canRate("READY_FOR_DELIVERY")).toBe(false);
  });

  it("reportar problema desde la asignación hasta la entrega", () => {
    expect(buyerActions.canReportIssue("ASSIGNED")).toBe(true);
    expect(buyerActions.canReportIssue("DELIVERED")).toBe(true);
    expect(buyerActions.canReportIssue("PENDING_ASSIGNMENT")).toBe(false);
    expect(buyerActions.canReportIssue("COMPLETED")).toBe(false);
    expect(buyerActions.canReportIssue("CANCELLED")).toBe(false);
  });

  it("el comprador no registra compras en ningún flujo (R-29)", () => {
    expect(Object.keys(buyerActions)).not.toContain("canConfirmPurchase");
  });
});

describe("statusLabel", () => {
  it("traduce EXPIRED y deja intactos los estados desconocidos", () => {
    expect(statusLabel("EXPIRED")).toBe("Expirado");
    expect(statusLabel("AWAITING_PURCHASE")).toBe("Compra pendiente");
    expect(statusLabel("UNKNOWN_STATE")).toBe("UNKNOWN_STATE");
  });
});
