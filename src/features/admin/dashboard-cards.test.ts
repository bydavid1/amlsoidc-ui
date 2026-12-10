import { describe, expect, it } from "vitest";
import type { Role } from "@/features/auth/schemas";
import { canAccessPath } from "./access";
import { hasPendingWork, moderationCards, ordersCards, pendingCards, PendingSources } from "./dashboard-cards";

const ready = (value: string | number) => ({ state: "ready" as const, value });
const sources: PendingSources = {
  payoutsDue: ready("50+"),
  refundsDue: ready(0),
  disputesOpen: ready(2),
  kycPending: { state: "loading" },
  ordersPendingAction: { state: "error" },
};
const accessFor = (...roles: Role[]) => (href: string) => canAccessPath(href, (role) => roles.includes(role));

describe("pendingCards", () => {
  it("ADMIN ve las cinco colas, con el dinero primero", () => {
    expect(pendingCards(sources, accessFor("ADMIN")).map((c) => c.id)).toEqual([
      "payouts-due",
      "refunds-due",
      "disputes-open",
      "kyc-pending",
      "orders-pending-action",
    ]);
  });

  it("cada rol ve solo las colas de sus secciones", () => {
    expect(pendingCards(sources, accessFor("OPS_AGENT")).map((c) => c.id)).toEqual(["orders-pending-action"]);
    expect(pendingCards(sources, accessFor("SOPORTE_DISPUTAS")).map((c) => c.id)).toEqual(["disputes-open"]);
    expect(pendingCards(sources, accessFor("RIESGO_LEGAL")).map((c) => c.id)).toEqual(["kyc-pending"]);
    expect(pendingCards(sources, accessFor("OPS_AGENT", "RIESGO_LEGAL")).map((c) => c.id)).toEqual([
      "kyc-pending",
      "orders-pending-action",
    ]);
  });

  it("la tarjeta de pedidos abre la cola filtrada por acción pendiente", () => {
    const card = pendingCards(sources, accessFor("OPS_AGENT"))[0];
    expect(card.href).toBe("/admin/operacion?accion=pendiente");
  });
});

describe("hasPendingWork", () => {
  it("cuenta «50+» y cifras mayores que cero como trabajo", () => {
    expect(hasPendingWork(ready("50+"))).toBe(true);
    expect(hasPendingWork(ready(3))).toBe(true);
    expect(hasPendingWork(ready("7"))).toBe(true);
  });

  it("cero, carga y error no cuentan", () => {
    expect(hasPendingWork(ready(0))).toBe(false);
    expect(hasPendingWork(ready("0"))).toBe(false);
    expect(hasPendingWork({ state: "loading" })).toBe(false);
    expect(hasPendingWork({ state: "error" })).toBe(false);
  });
});

describe("tarjetas de métricas", () => {
  it("no repiten las colas del bloque Pendientes", () => {
    const orders = ordersCards({
      byFlow: [{ flowType: "BRINGO_PURCHASES_HUB_DELIVERY", count: 4 }],
      byStep: [],
      pendingActionCount: 3,
    });
    expect(orders.map((c) => c.id)).toEqual(["orders-flow-BRINGO_PURCHASES_HUB_DELIVERY"]);
    const moderation = moderationCards({
      kycPendingCount: 1,
      blockedDocumentsCount: 2,
      travelersWithLimitOverrideCount: 3,
      suspendedUsersCount: 4,
    });
    expect(moderation.map((c) => c.id)).not.toContain("kyc-pending");
  });
});
