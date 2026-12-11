"use client";

import { useQuery } from "@tanstack/react-query";
import { z } from "zod";
import { apiGet } from "@/lib/api/client";
import { sizeCategorySchema } from "@/features/orders/schemas";

/** Curaduría de Bringo: productos para inspirar al comprador. */
export const recommendedProductSchema = z.object({
  id: z.string(),
  name: z.string(),
  productUrl: z.string(),
  imageUrl: z.string().nullable(),
  estimatedPriceAmount: z.coerce.number(),
  estimatedPriceCurrency: z.string(),
  sizeCategory: sizeCategorySchema,
  originCountryId: z.string(),
  estimatedTotalAmount: z.coerce.number(),
});
export type RecommendedProduct = z.infer<typeof recommendedProductSchema>;

async function fetchRecommendedProducts(): Promise<RecommendedProduct[]> {
  return z
    .array(recommendedProductSchema)
    .parse(await apiGet<RecommendedProduct[]>("/recommended-products"));
}

const RECOMMENDED_KEY = ["catalog", "recommended"] as const;

export function useRecommendedProducts() {
  return useQuery({
    queryKey: RECOMMENDED_KEY,
    queryFn: fetchRecommendedProducts,
    staleTime: 5 * 60_000,
  });
}

/**
 * Un producto recomendado activo, por id, de la misma consulta que la vitrina.
 * `null` si no está en la lista (desactivado o id desconocido).
 */
export function useRecommendedProduct(id: string | undefined) {
  return useQuery({
    queryKey: RECOMMENDED_KEY,
    queryFn: fetchRecommendedProducts,
    staleTime: 5 * 60_000,
    enabled: !!id,
    select: (products) => products.find((product) => product.id === id) ?? null,
  });
}
