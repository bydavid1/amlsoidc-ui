import { describe, expect, it } from "vitest";
import type { AdminOrder, Payout } from "./api";
import { CSV_BOM, toCsv } from "./csv";
import { ORDER_FINANCE_COLUMNS, PAYOUT_COLUMNS, REFUND_COLUMNS } from "./exports";

const payout: Payout = {
  paymentId: "p-1",
  orderId: "o-1",
  productName: "Cámara, kit 18-45 mm",
  travelerFirstName: "Mario",
  travelerPhone: "+503 7100 0002",
  rewardAmount: 42.5,
  payoutStatus: "DUE",
  paidAt: "2026-12-10T15:00:00.000Z",
  payoutAt: null,
};

const order: AdminOrder = {
  id: "o-1",
  status: "IN_TRANSIT",
  flowType: "BRINGO_PURCHASES_HUB_DELIVERY",
  flowStep: "IN_TRANSIT_TO_HUB",
  fulfillmentStatus: "RECEIVED_BY_TRAVELER",
  productName: "Reloj",
  buyerEmail: "=cmd@example.test",
  travelerName: null,
  travelerEmail: "viajero@example.test",
  originCountryId: "us",
  destinationCountryId: "sv",
  createdAt: "2026-12-01T10:00:00.000Z",
  sizeCategory: "SMALL",
  estimatedPriceAmount: 449.99,
  travelerRewardAmount: 30,
  platformFeeAmount: 4.5,
  buyerTotalAmount: 484.49,
};

const body = (csv: string) => csv.slice(CSV_BOM.length).split("\r\n");

describe("exportaciones", () => {
  it("pagos al viajero: importe con dos decimales, teléfono como texto y fecha vacía si falta", () => {
    const [header, row] = body(toCsv([payout], PAYOUT_COLUMNS));
    expect(header).toBe(
      "ID de pago,ID de pedido,Producto,Viajero,Teléfono del viajero,Importe,Estado,Fecha de cobro al comprador,Fecha de pago al viajero",
    );
    // el teléfono empieza por «+»: se neutraliza como posible fórmula
    expect(row).toBe(`p-1,o-1,"Cámara, kit 18-45 mm",Mario,'+503 7100 0002,42.50,Pendiente,2026-12-10T15:00:00.000Z,`);
  });

  it("reembolsos: importe y moneda", () => {
    const [, row] = body(toCsv([{ paymentId: "p", orderId: "o", amount: 159.9, currency: "USD" }], REFUND_COLUMNS));
    expect(row).toBe("p,o,159.90,USD");
  });

  it("finanzas: desglose completo y protección de celdas de texto", () => {
    const [header, row] = body(toCsv([order], ORDER_FINANCE_COLUMNS));
    expect(header.split(",")).toHaveLength(11);
    expect(row).toContain("'=cmd@example.test");
    expect(row).toContain("viajero@example.test");
    expect(row).toContain("Flujo C · Entrega por hub");
    expect(row.endsWith("449.99,30.00,4.50,484.49")).toBe(true);
  });
});
