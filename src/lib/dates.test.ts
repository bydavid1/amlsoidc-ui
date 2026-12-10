import { describe, expect, it } from "vitest";
import { formatDay } from "./dates";

describe("formatDay", () => {
  it("muestra el día guardado aunque la zona local esté detrás de UTC", () => {
    expect(formatDay("2026-12-22T00:00:00.000Z")).toBe("22 dic 2026");
    expect(formatDay("2026-01-01T00:00:00.000Z", "d 'de' MMMM")).toBe("1 de enero");
  });
});
