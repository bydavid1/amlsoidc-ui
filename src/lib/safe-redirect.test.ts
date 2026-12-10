import { describe, expect, it } from "vitest";
import { safeNextPath } from "./safe-redirect";

describe("safeNextPath", () => {
  it("acepta rutas internas", () => {
    expect(safeNextPath("/comprar/nuevo", "/onboarding")).toBe("/comprar/nuevo");
    expect(safeNextPath("/viajar?x=1#y", "/onboarding")).toBe("/viajar?x=1#y");
  });

  it("usa el respaldo si no hay valor", () => {
    expect(safeNextPath(null, "/onboarding")).toBe("/onboarding");
    expect(safeNextPath("", "/onboarding")).toBe("/onboarding");
  });

  it("rechaza destinos externos", () => {
    for (const value of [
      "https://sitio-externo.com",
      "//sitio-externo.com",
      "/\\sitio-externo.com",
      "javascript:alert(1)",
      "comprar",
      "/\t/sitio-externo.com",
      "/\n/sitio-externo.com",
      "/ /sitio-externo.com",
    ]) {
      expect(safeNextPath(value, "/onboarding")).toBe("/onboarding");
    }
  });
});
