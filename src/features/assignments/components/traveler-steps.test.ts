import { describe, expect, it } from "vitest";
import { travelerProgress } from "./traveler-steps";

/**
 * Los pasos del viajero solo traducen `flowStepIndex` (espejo del backend).
 * Se fija una rama por flujo y los casos sin progreso.
 */
describe("travelerProgress", () => {
  it("Flujo A: la compra es el primer paso y entregado completa el progreso", () => {
    const pending = travelerProgress({
      flowType: "TRAVELER_PURCHASES_PRODUCT",
      orderStatus: "ASSIGNED",
      fulfillmentStatus: "AWAITING_PURCHASE",
    });
    expect(pending).toEqual({
      steps: ["Compra", "Producto comprado", "En tránsito", "Entregado"],
      current: 0,
      complete: false,
    });

    const delivered = travelerProgress({
      flowType: "TRAVELER_PURCHASES_PRODUCT",
      orderStatus: "DELIVERED",
      fulfillmentStatus: null,
    });
    expect(delivered?.complete).toBe(true);
    expect(delivered?.current).toBe(3);
  });

  it("Flujo B: con el producto recibido, el paso en curso es «Producto recibido»", () => {
    const progress = travelerProgress({
      flowType: "BRINGO_PURCHASES_DIRECT_DELIVERY",
      orderStatus: "SOURCING",
      fulfillmentStatus: "RECEIVED_BY_TRAVELER",
    });
    expect(progress?.steps).toHaveLength(5);
    expect(progress?.steps[progress.current]).toBe("Producto recibido");
    expect(progress?.complete).toBe(false);
  });

  it("Flujo C: en tránsito y luego en el punto de recepción", () => {
    const inTransit = travelerProgress({
      flowType: "BRINGO_PURCHASES_HUB_DELIVERY",
      orderStatus: "IN_TRANSIT",
      fulfillmentStatus: "RECEIVED_BY_TRAVELER",
    });
    expect(inTransit?.steps).toHaveLength(7);
    expect(inTransit?.steps[inTransit.current]).toBe("En tránsito");

    const atHub = travelerProgress({
      flowType: "BRINGO_PURCHASES_HUB_DELIVERY",
      orderStatus: "READY_FOR_DELIVERY",
      fulfillmentStatus: "HUB_RECEIVED_BY_BRINGO",
    });
    expect(atHub?.steps[atHub.current]).toBe("Punto de recepción");
  });

  it("sin progreso para estados de excepción o flujos desconocidos", () => {
    expect(
      travelerProgress({
        flowType: "BRINGO_PURCHASES_HUB_DELIVERY",
        orderStatus: "DISPUTED",
        fulfillmentStatus: "PURCHASED",
      }),
    ).toBeNull();
    expect(
      travelerProgress({ flowType: "OTRO", orderStatus: "ASSIGNED", fulfillmentStatus: null }),
    ).toBeNull();
  });
});
