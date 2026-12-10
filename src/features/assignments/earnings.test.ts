import { describe, expect, it } from "vitest";
import {
  groupAssignmentsByWorkState,
  loadedCountLabel,
  summarizeTravelerEarnings,
  travelerWorkState,
} from "./earnings";

const FLOW_A = "TRAVELER_PURCHASES_PRODUCT";
const FLOW_B = "BRINGO_PURCHASES_DIRECT_DELIVERY";
const FLOW_C = "BRINGO_PURCHASES_HUB_DELIVERY";

type Row = {
  id: string;
  status: "OFFERED" | "ACCEPTED" | "REJECTED" | "EXPIRED" | "CANCELLED";
  orderStatus: string;
  flowType: string;
  travelerRewardAmount: number;
  payoutStatus?: "NOT_DUE" | "DUE" | "PAID_OUT" | null;
};

function row(overrides: Partial<Row>): Row {
  return {
    id: "a",
    status: "ACCEPTED",
    orderStatus: "ASSIGNED",
    flowType: FLOW_C,
    travelerRewardAmount: 10,
    ...overrides,
  };
}

describe("travelerWorkState", () => {
  it("Flujo C: el trabajo termina al recibir el hub el paquete (READY_FOR_DELIVERY)", () => {
    expect(travelerWorkState(row({ flowType: FLOW_C, orderStatus: "IN_TRANSIT" }))).toBe("in-progress");
    expect(travelerWorkState(row({ flowType: FLOW_C, orderStatus: "READY_FOR_DELIVERY" }))).toBe("completed");
    expect(travelerWorkState(row({ flowType: FLOW_C, orderStatus: "DELIVERED" }))).toBe("completed");
    expect(travelerWorkState(row({ flowType: FLOW_C, orderStatus: "COMPLETED" }))).toBe("completed");
  });

  it("Flujos A y B: el trabajo termina en DELIVERED", () => {
    for (const flowType of [FLOW_A, FLOW_B]) {
      expect(travelerWorkState(row({ flowType, orderStatus: "READY_FOR_DELIVERY" }))).toBe("in-progress");
      expect(travelerWorkState(row({ flowType, orderStatus: "DELIVERED" }))).toBe("completed");
      expect(travelerWorkState(row({ flowType, orderStatus: "COMPLETED" }))).toBe("completed");
    }
  });

  it("estados previos a la entrega cuentan como en curso", () => {
    for (const orderStatus of ["ASSIGNED", "SOURCING", "IN_TRANSIT"]) {
      expect(travelerWorkState(row({ orderStatus }))).toBe("in-progress");
    }
  });

  it("disputa, entrega fallida o estado desconocido quedan fuera de las sumas", () => {
    expect(travelerWorkState(row({ orderStatus: "DISPUTED" }))).toBe("on-hold");
    expect(travelerWorkState(row({ orderStatus: "DELIVERY_FAILED" }))).toBe("on-hold");
    expect(travelerWorkState(row({ orderStatus: "ALGO_NUEVO" }))).toBe("on-hold");
  });

  it("asignación no aceptada o pedido cancelado/expirado no cuenta", () => {
    expect(travelerWorkState(row({ status: "CANCELLED", orderStatus: "DELIVERED" }))).toBe("closed");
    expect(travelerWorkState(row({ status: "EXPIRED" }))).toBe("closed");
    expect(travelerWorkState(row({ orderStatus: "CANCELLED" }))).toBe("closed");
    expect(travelerWorkState(row({ orderStatus: "EXPIRED" }))).toBe("closed");
  });
});

describe("summarizeTravelerEarnings", () => {
  it("suma el pago del viajero por grupo y cuenta los encargos", () => {
    const summary = summarizeTravelerEarnings([
      row({ id: "1", orderStatus: "ASSIGNED", travelerRewardAmount: 30.45 }),
      row({ id: "2", orderStatus: "IN_TRANSIT", travelerRewardAmount: 20.1 }),
      row({ id: "3", flowType: FLOW_C, orderStatus: "READY_FOR_DELIVERY", travelerRewardAmount: 53 }),
      row({ id: "4", flowType: FLOW_A, orderStatus: "READY_FOR_DELIVERY", travelerRewardAmount: 28 }),
      row({ id: "5", flowType: FLOW_B, orderStatus: "COMPLETED", travelerRewardAmount: 0.2 }),
      row({ id: "6", orderStatus: "DISPUTED", travelerRewardAmount: 99 }),
      row({ id: "7", status: "CANCELLED", travelerRewardAmount: 99 }),
    ]);
    expect(summary.inProgress).toEqual({ count: 3, amount: 78.55 });
    expect(summary.completed).toEqual({ count: 2, amount: 53.2 });
    expect(summary.onHoldCount).toBe(1);
  });

  it("no acumula error de coma flotante", () => {
    const summary = summarizeTravelerEarnings([
      row({ id: "1", travelerRewardAmount: 0.1 }),
      row({ id: "2", travelerRewardAmount: 0.2 }),
    ]);
    expect(summary.inProgress.amount).toBe(0.3);
  });

  it("lista vacía da ceros", () => {
    expect(summarizeTravelerEarnings([])).toEqual({
      inProgress: { count: 0, amount: 0 },
      completed: { count: 0, amount: 0 },
      awaitingPayout: { count: 0, amount: 0 },
      paidOut: { count: 0, amount: 0 },
      payoutKnown: true,
      onHoldCount: 0,
    });
  });

  it("separa los completados pagados de los pendientes de pago", () => {
    const summary = summarizeTravelerEarnings([
      row({ id: "1", orderStatus: "READY_FOR_DELIVERY", payoutStatus: "DUE", travelerRewardAmount: 20.45 }),
      row({ id: "2", orderStatus: "COMPLETED", payoutStatus: "PAID_OUT", travelerRewardAmount: 28 }),
      row({ id: "3", orderStatus: "DELIVERED", payoutStatus: null, travelerRewardAmount: 5 }),
      row({ id: "4", orderStatus: "ASSIGNED", payoutStatus: "NOT_DUE", travelerRewardAmount: 99 }),
    ]);
    expect(summary.payoutKnown).toBe(true);
    expect(summary.completed).toEqual({ count: 3, amount: 53.45 });
    expect(summary.paidOut).toEqual({ count: 1, amount: 28 });
    expect(summary.awaitingPayout).toEqual({ count: 2, amount: 25.45 });
  });

  it("sin payoutStatus (API anterior) no separa pagado de pendiente", () => {
    const summary = summarizeTravelerEarnings([row({ id: "1", orderStatus: "COMPLETED" })]);
    expect(summary.payoutKnown).toBe(false);
  });
});

describe("groupAssignmentsByWorkState", () => {
  it("agrupa por pestaña y conserva el orden recibido", () => {
    const groups = groupAssignmentsByWorkState([
      row({ id: "1", orderStatus: "DELIVERED" }),
      row({ id: "2", orderStatus: "ASSIGNED" }),
      row({ id: "3", status: "CANCELLED" }),
      row({ id: "4", orderStatus: "DISPUTED" }),
      row({ id: "5", orderStatus: "READY_FOR_DELIVERY", flowType: FLOW_C }),
    ]);
    expect(groups.active.map((a) => a.id)).toEqual(["2", "4"]);
    expect(groups.completed.map((a) => a.id)).toEqual(["1", "5"]);
    expect(groups.closed.map((a) => a.id)).toEqual(["3"]);
  });
});

describe("loadedCountLabel", () => {
  it("marca el conteo como mínimo cuando quedan páginas", () => {
    expect(loadedCountLabel(50, true)).toBe("50+");
    expect(loadedCountLabel(3, false)).toBe("3");
  });
});
