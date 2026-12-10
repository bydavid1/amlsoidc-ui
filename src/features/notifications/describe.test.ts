import { describe, expect, it } from "vitest";

import { describeNotification } from "./describe";

describe("describeNotification", () => {
  it("TRAVELER_ASSIGNED con nombre enlaza al pedido", () => {
    expect(
      describeNotification({
        type: "TRAVELER_ASSIGNED",
        payload: { orderId: "o1", travelerFirstName: "Ana" },
      }),
    ).toEqual({ text: "Viajero asignado al pedido: Ana.", href: "/comprar/o1" });
  });

  it("TRAVELER_ASSIGNED sin nombre ni pedido usa texto impersonal y la lista", () => {
    expect(describeNotification({ type: "TRAVELER_ASSIGNED", payload: {} })).toEqual({
      text: "Viajero asignado al pedido.",
      href: "/comprar",
    });
  });

  it("IN_TRANSIT no cablea un país de destino", () => {
    const { text } = describeNotification({
      type: "ORDER_STATUS_CHANGED",
      payload: { orderId: "o1", to: "IN_TRANSIT", travelerFirstName: "Ana" },
    });
    expect(text).toBe("Pedido en tránsito hacia el país de destino.");
    expect(text).not.toMatch(/El Salvador/);
  });

  it("acepta estados de sub-flujo con prefijo fulfillment:", () => {
    expect(
      describeNotification({
        type: "ORDER_STATUS_CHANGED",
        payload: { orderId: "o1", to: "fulfillment:RECEIVED_BY_TRAVELER" },
      }).text,
    ).toBe("Paquete recibido por el viajero.");
  });

  it("EXPIRED explica la expiración (R-35)", () => {
    expect(
      describeNotification({ type: "ORDER_STATUS_CHANGED", payload: { orderId: "o1", to: "EXPIRED" } }),
    ).toEqual({
      text: "Pedido expirado: la fecha límite pasó sin viajero asignado.",
      href: "/comprar/o1",
    });
  });

  it("un estado sin texto propio usa la etiqueta de order-status", () => {
    expect(
      describeNotification({ type: "ORDER_STATUS_CHANGED", payload: { to: "DELIVERED" } }).text,
    ).toMatch(/^Estado del pedido actualizado: .+\.$/);
  });

  it("ASSIGNMENT_CANCELLED va al tablero del viajero", () => {
    expect(
      describeNotification({
        type: "ASSIGNMENT_CANCELLED",
        payload: { orderId: "o1", assignmentId: "a1", productName: "Consola" },
      }),
    ).toEqual({ text: "Asignación cancelada: Consola.", href: "/viajar/encargos" });
  });

  it("un tipo desconocido no rompe y va a la bandeja", () => {
    expect(describeNotification({ type: "SOMETHING_NEW", payload: {} })).toEqual({
      text: "Notificación nueva.",
      href: "/notificaciones",
    });
  });
});
