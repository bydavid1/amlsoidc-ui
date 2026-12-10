import { describe, expect, it } from "vitest";
import { isAvailableOrderSort, sortAvailableOrders } from "./sort-available";

const orders = [
  { id: "a", createdAt: "2026-12-01T10:00:00.000Z", travelerRewardAmount: 20, neededBy: null },
  { id: "b", createdAt: "2026-12-03T10:00:00.000Z", travelerRewardAmount: 53, neededBy: "2026-12-30T00:00:00.000Z" },
  { id: "c", createdAt: "2026-12-02T10:00:00.000Z", travelerRewardAmount: 30.45, neededBy: "2026-12-20T00:00:00.000Z" },
  { id: "d", createdAt: "2026-12-04T10:00:00.000Z", travelerRewardAmount: 53, neededBy: null },
];

const ids = (list: { id: string }[]) => list.map((o) => o.id);

describe("sortAvailableOrders", () => {
  it("más recientes: por fecha de creación descendente", () => {
    expect(ids(sortAvailableOrders(orders, "recent"))).toEqual(["d", "b", "c", "a"]);
  });

  it("mayor pago: por pago del viajero descendente; empate, el más reciente primero", () => {
    expect(ids(sortAvailableOrders(orders, "reward"))).toEqual(["d", "b", "c", "a"]);
    expect(ids(sortAvailableOrders(orders.slice(0, 3), "reward"))).toEqual(["b", "c", "a"]);
  });

  it("fecha límite más próxima: ascendente y los encargos sin fecha al final", () => {
    expect(ids(sortAvailableOrders(orders, "needed-by"))).toEqual(["c", "b", "d", "a"]);
  });

  it("no modifica la lista original", () => {
    const copy = [...orders];
    sortAvailableOrders(orders, "reward");
    expect(orders).toEqual(copy);
  });
});

describe("isAvailableOrderSort", () => {
  it("acepta solo las opciones definidas", () => {
    expect(isAvailableOrderSort("reward")).toBe(true);
    expect(isAvailableOrderSort("price")).toBe(false);
  });
});
