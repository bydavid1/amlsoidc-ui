import type { SizeCategory } from "./schemas";

/**
 * Parámetros de URL de `/comprar/nuevo`. Funciones puras, sin React.
 *
 * | Parámetro | Campo |
 * |-----------|-------|
 * | `product` | Id de un producto recomendado: los datos salen del catálogo y no son editables |
 * | `name`    | Nombre del producto |
 * | `url`     | Enlace del producto |
 * | `price`   | Precio del producto (USD, > 0) |
 * | `size`    | `SMALL` · `MEDIUM` · `LARGE`; sin él no se preselecciona tamaño |
 * | `repeat`  | `1` si viene de «Repetir pedido» (muestra el aviso de verificar precio) |
 *
 * Con `product`, el resto de parámetros se ignora: un producto recomendado no
 * se precarga desde la URL, para que no se pueda alterar editándola.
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
  /** Id de producto recomendado; con él, el formulario bloquea los datos del producto. */
  productId: string | undefined;
  name: string;
  url: string;
  price: number | undefined;
  size: SizeCategory | undefined;
  repeat: boolean;
}

export function parseOrderPrefill(params: { get(key: string): string | null }): OrderPrefill {
  const rawPrice = params.get("price");
  const price = rawPrice !== null && rawPrice.trim() !== "" ? Number(rawPrice) : Number.NaN;
  const productId = params.get("product")?.trim();
  return {
    productId: productId ? productId : undefined,
    name: params.get("name") ?? "",
    url: params.get("url") ?? "",
    price: Number.isFinite(price) && price > 0 ? price : undefined,
    size: parseSizeCategory(params.get("size")),
    repeat: params.get("repeat") === "1",
  };
}

/** Enlace de «Crear pedido» de un producto recomendado: solo el id. */
export function recommendedProductHref(productId: string): string {
  return `/comprar/nuevo?${new URLSearchParams({ product: productId }).toString()}`;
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
