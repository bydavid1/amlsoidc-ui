import type { SizeCategory } from "./schemas";

/**
 * Parámetros de URL de `/comprar/nuevo`: los usan los productos recomendados
 * y «Repetir pedido». Funciones puras, sin React.
 *
 * | Parámetro | Campo |
 * |-----------|-------|
 * | `name`    | Nombre del producto |
 * | `url`     | Enlace del producto |
 * | `price`   | Precio del producto (USD, > 0) |
 * | `size`    | `SMALL` · `MEDIUM` · `LARGE`; sin él no se preselecciona tamaño |
 * | `repeat`  | `1` si viene de «Repetir pedido» (muestra el aviso de verificar precio) |
 *
 * `image` lo envía la vitrina, pero el formulario no lo usa.
 */

export const SIZE_CATEGORIES: readonly SizeCategory[] = ["SMALL", "MEDIUM", "LARGE"];

/** Límite de `CreateOrderDto` y `PricingQuoteQueryDto`: dos decimales como máximo. */
export function hasAtMostTwoDecimals(value: number): boolean {
  return Math.abs(Math.round(value * 100) - value * 100) < 1e-6;
}

/** Precio que el backend acepta cotizar: número finito, de 0 a 1.000.000, con dos decimales como máximo. */
export function isQuotablePrice(value: unknown): value is number {
  return (
    typeof value === "number" &&
    Number.isFinite(value) &&
    value >= 0 &&
    value <= 1_000_000 &&
    hasAtMostTwoDecimals(value)
  );
}

export function parseSizeCategory(value: string | null | undefined): SizeCategory | undefined {
  return SIZE_CATEGORIES.find((size) => size === value);
}

export interface OrderPrefill {
  name: string;
  url: string;
  price: number | undefined;
  size: SizeCategory | undefined;
  repeat: boolean;
}

export function parseOrderPrefill(params: { get(key: string): string | null }): OrderPrefill {
  const rawPrice = params.get("price");
  const price = rawPrice !== null && rawPrice.trim() !== "" ? Number(rawPrice) : Number.NaN;
  return {
    name: params.get("name") ?? "",
    url: params.get("url") ?? "",
    price: Number.isFinite(price) && price > 0 ? price : undefined,
    size: parseSizeCategory(params.get("size")),
    repeat: params.get("repeat") === "1",
  };
}

/** Enlace de «Repetir pedido»: nombre, enlace, precio y tamaño del pedido original. */
export function repeatOrderHref(order: {
  productName: string;
  productUrl: string;
  estimatedPriceAmount: number;
  sizeCategory: string;
}): string {
  const params = new URLSearchParams({
    name: order.productName,
    url: order.productUrl,
    price: String(order.estimatedPriceAmount),
  });
  const size = parseSizeCategory(order.sizeCategory);
  if (size) params.set("size", size);
  params.set("repeat", "1");
  return `/comprar/nuevo?${params.toString()}`;
}
