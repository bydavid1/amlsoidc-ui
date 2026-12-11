import { describe, expect, it } from "vitest";
import {
  hasAtMostTwoDecimals,
  isQuotablePrice,
  parseOrderPrefill,
  parseSizeCategory,
  recommendedProductHref,
  repeatOrderHref,
} from "./order-prefill";
import { createOrderFormSchema } from "./schemas";

describe("parseOrderPrefill", () => {
  it("lee nombre, enlace, precio, tamaño y repetición", () => {
    const params = new URLSearchParams({
      name: "Nintendo Switch OLED",
      url: "https://www.amazon.com/dp/B098RKWHHZ",
      price: "349.99",
      size: "LARGE",
      repeat: "1",
    });
    expect(parseOrderPrefill(params)).toEqual({
      productId: undefined,
      name: "Nintendo Switch OLED",
      url: "https://www.amazon.com/dp/B098RKWHHZ",
      price: 349.99,
      size: "LARGE",
      repeat: true,
    });
  });

  it("sin parámetros no preselecciona tamaño ni precio", () => {
    expect(parseOrderPrefill(new URLSearchParams())).toEqual({
      productId: undefined,
      name: "",
      url: "",
      price: undefined,
      size: undefined,
      repeat: false,
    });
  });

  it("descarta un tamaño o un precio no válidos", () => {
    const params = new URLSearchParams({ price: "abc", size: "XL" });
    expect(parseOrderPrefill(params).price).toBeUndefined();
    expect(parseOrderPrefill(params).size).toBeUndefined();
    expect(parseOrderPrefill(new URLSearchParams({ price: "0" })).price).toBeUndefined();
    expect(parseOrderPrefill(new URLSearchParams({ price: "" })).price).toBeUndefined();
    expect(parseSizeCategory("small")).toBeUndefined();
  });
});

describe("recommendedProductHref", () => {
  it("lleva solo el id del producto recomendado", () => {
    const href = recommendedProductHref("6f1c2a54-0b7e-4d0e-9a51-3f0f2c1d9e77");
    const params = new URLSearchParams(href.split("?")[1]);
    expect(href.startsWith("/comprar/nuevo?")).toBe(true);
    expect([...params.keys()]).toEqual(["product"]);
    expect(parseOrderPrefill(params).productId).toBe("6f1c2a54-0b7e-4d0e-9a51-3f0f2c1d9e77");
  });

  it("ignora un id vacío", () => {
    expect(parseOrderPrefill(new URLSearchParams({ product: "  " })).productId).toBeUndefined();
  });
});

describe("repeatOrderHref", () => {
  it("precarga nombre, enlace, precio y tamaño, y marca la repetición", () => {
    const href = repeatOrderHref({
      productName: "Audífonos Sony WH-1000XM5",
      productUrl: "https://www.bestbuy.com/site/sony/6505727.p?skuId=6505727&intl=nosplash",
      estimatedPriceAmount: 399.99,
      sizeCategory: "SMALL",
    });
    expect(href.startsWith("/comprar/nuevo?")).toBe(true);
    const parsed = parseOrderPrefill(new URLSearchParams(href.split("?")[1]));
    expect(parsed).toEqual({
      productId: undefined,
      name: "Audífonos Sony WH-1000XM5",
      url: "https://www.bestbuy.com/site/sony/6505727.p?skuId=6505727&intl=nosplash",
      price: 399.99,
      size: "SMALL",
      repeat: true,
    });
  });

  it("omite un tamaño desconocido", () => {
    const href = repeatOrderHref({
      productName: "X",
      productUrl: "https://a.test",
      estimatedPriceAmount: 10,
      sizeCategory: "HUGE",
    });
    expect(new URLSearchParams(href.split("?")[1]).has("size")).toBe(false);
  });
});

describe("precio cotizable", () => {
  it("acepta hasta dos decimales, como el DTO", () => {
    expect(hasAtMostTwoDecimals(19.99)).toBe(true);
    expect(hasAtMostTwoDecimals(1099)).toBe(true);
    expect(hasAtMostTwoDecimals(12.345)).toBe(false);
    expect(isQuotablePrice(0)).toBe(true);
    expect(isQuotablePrice(-1)).toBe(false);
    expect(isQuotablePrice(1_000_001)).toBe(false);
    expect(isQuotablePrice(undefined)).toBe(false);
    expect(isQuotablePrice(Number.NaN)).toBe(false);
  });
});

describe("createOrderFormSchema: tamaño del paquete", () => {
  const base = {
    destinationCountryId: "c",
    destinationCityId: "d",
    productName: "Producto",
    productUrl: "https://tienda.test/p",
    estimatedPriceAmount: 100,
    neededBy: "",
  };

  it("es obligatorio", () => {
    const result = createOrderFormSchema.safeParse(base);
    expect(result.success).toBe(false);
    const issue = result.error?.issues.find((i) => i.path[0] === "sizeCategory");
    expect(issue?.message).toBe("Selecciona el tamaño del paquete");
  });

  it("acepta SMALL, MEDIUM y LARGE", () => {
    for (const sizeCategory of ["SMALL", "MEDIUM", "LARGE"]) {
      expect(createOrderFormSchema.safeParse({ ...base, sizeCategory }).success).toBe(true);
    }
  });

  it("rechaza precios con más de dos decimales", () => {
    const result = createOrderFormSchema.safeParse({ ...base, sizeCategory: "SMALL", estimatedPriceAmount: 10.555 });
    expect(result.error?.issues[0]?.message).toBe("Máximo 2 decimales");
  });
});
