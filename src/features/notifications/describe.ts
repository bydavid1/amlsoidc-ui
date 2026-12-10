import { statusLabel } from "@/components/status/order-status";

/** Forma mínima que necesita la traducción (coincide con `AppNotification`). */
export interface NotificationLike {
  type: string;
  payload: Record<string, unknown>;
}

function str(value: unknown): string | null {
  return typeof value === "string" && value.length > 0 ? value : null;
}

/** Estados con texto propio; el resto usa la etiqueta de `order-status.ts`. */
const ORDER_STATUS_TEXT: Record<string, string> = {
  SOURCING: "Compra del producto en gestión.",
  RECEIVED_BY_TRAVELER: "Paquete recibido por el viajero.",
  IN_TRANSIT: "Pedido en tránsito hacia el país de destino.",
  READY_FOR_DELIVERY: "Pedido listo para entrega.",
  // R-35: la API expira cada hora los pedidos sin viajero cuya fecha límite pasó
  EXPIRED: "Pedido expirado: la fecha límite pasó sin viajero asignado.",
};

/**
 * Estado destino de un `ORDER_STATUS_CHANGED`, sin el prefijo `fulfillment:`
 * de los sub-flujos. `null` para cualquier otro tipo o si falta el dato.
 * Lo usa también la bandeja para elegir el icono de cada fila.
 */
export function notificationOrderState(n: NotificationLike): string | null {
  if (n.type !== "ORDER_STATUS_CHANGED") return null;
  const to = str(n.payload.to);
  if (!to) return null;
  return to.startsWith("fulfillment:") ? to.slice("fulfillment:".length) : to;
}

/**
 * Traducción del evento a texto + destino de navegación.
 * Sin dependencias de React para poder probarla en aislamiento.
 */
export function describeNotification(n: NotificationLike): { text: string; href: string } {
  const orderId = str(n.payload.orderId);
  const orderHref = orderId ? `/comprar/${orderId}` : "/comprar";
  switch (n.type) {
    case "TRAVELER_ASSIGNED": {
      const name = str(n.payload.travelerFirstName);
      return {
        text: name ? `Viajero asignado al pedido: ${name}.` : "Viajero asignado al pedido.",
        href: orderHref,
      };
    }
    case "ORDER_STATUS_CHANGED": {
      const state = notificationOrderState(n) ?? "";
      return {
        text: ORDER_STATUS_TEXT[state] ?? `Estado del pedido actualizado: ${statusLabel(state)}.`,
        href: orderHref,
      };
    }
    case "ASSIGNMENT_CANCELLED": {
      // dirigida al viajero: su asignación se canceló (pedido cancelado o devuelto)
      const productName = str(n.payload.productName);
      return {
        text: productName ? `Asignación cancelada: ${productName}.` : "Asignación cancelada.",
        href: "/viajar/encargos",
      };
    }
    default:
      return { text: "Notificación nueva.", href: "/notificaciones" };
  }
}
