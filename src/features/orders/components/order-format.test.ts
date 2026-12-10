import { Container, Package, ShoppingBag } from "lucide-react";
import { describe, expect, it } from "vitest";
import { formatMoney, listDisplayStatus, sizeIcon, sizeLabel, storeHost } from "./order-format";

describe("formatMoney", () => {
  it("usa símbolo, separador de miles y dos decimales", () => {
    expect(formatMoney(1180.5)).toBe("$1,180.50");
    expect(formatMoney(0)).toBe("$0.00");
  });

  it("no falla con un código de moneda desconocido", () => {
    expect(formatMoney(10, "XXXX")).toBe("10.00");
  });
});

describe("sizeIcon / sizeLabel", () => {
  it("asigna un icono y una etiqueta por tamaño", () => {
    expect(sizeIcon("SMALL")).toBe(ShoppingBag);
    expect(sizeIcon("MEDIUM")).toBe(Package);
    expect(sizeIcon("LARGE")).toBe(Container);
    expect(sizeLabel("LARGE")).toBe("Grande");
  });

  it("degrada sin romper ante un valor desconocido", () => {
    expect(sizeIcon("XL")).toBe(Package);
    expect(sizeLabel("XL")).toBe("XL");
  });
});

describe("listDisplayStatus", () => {
  it("muestra el sub-estado del Fulfillment solo durante SOURCING", () => {
    expect(listDisplayStatus("SOURCING", "PURCHASED")).toBe("PURCHASED");
    expect(listDisplayStatus("SOURCING", null)).toBe("SOURCING");
    expect(listDisplayStatus("IN_TRANSIT", "RECEIVED_BY_TRAVELER")).toBe("IN_TRANSIT");
  });
});

describe("storeHost", () => {
  it("extrae el dominio sin www", () => {
    expect(storeHost("https://www.amazon.com/dp/B09XS7JWHH")).toBe("amazon.com");
    expect(storeHost("no es un enlace")).toBeNull();
  });
});
