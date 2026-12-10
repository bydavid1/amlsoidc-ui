"use client";

import { Store } from "lucide-react";
import Link from "next/link";
import { IconTile } from "@/components/feedback/icon-tile";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import {
  formatMoney,
  sizeIcon,
  sizeLabel,
  storeHost,
} from "@/features/orders/components/order-format";
import { useRecommendedProducts, RecommendedProduct } from "../api";

/** "Crear pedido" pre-llena el formulario de nuevo pedido vía query params. */
function prefillHref(p: RecommendedProduct): string {
  const params = new URLSearchParams({
    name: p.name,
    url: p.productUrl,
    price: String(p.estimatedPriceAmount),
    size: p.sizeCategory,
    ...(p.imageUrl ? { image: p.imageUrl } : {}),
  });
  return `/comprar/nuevo?${params.toString()}`;
}

/**
 * En móvil, carrusel horizontal con scroll-snap (la tarjeta siguiente asoma
 * para indicar el desplazamiento); desde `sm`, rejilla de tres columnas.
 */
const TRACK_CLASS =
  "-mx-4 flex snap-x snap-mandatory scroll-px-4 gap-3 overflow-x-auto px-4 pb-1 [scrollbar-width:none] sm:mx-0 sm:grid sm:grid-cols-3 sm:gap-4 sm:overflow-visible sm:px-0 sm:pb-0";
const ITEM_CLASS = "w-[208px] shrink-0 snap-start sm:w-auto";

export function RecommendedProducts() {
  const query = useRecommendedProducts();
  const products = query.data ?? [];

  // Contenido de apoyo: si falla o no hay productos, la sección no se muestra.
  if (!query.isLoading && products.length === 0) return null;

  return (
    <section aria-labelledby="recommended-products-title" className="space-y-4">
      <div className="flex items-center gap-3">
        <IconTile icon={Store} size="sm" />
        <div className="min-w-0">
          <h2 id="recommended-products-title" className="title-md text-ink">
            Productos recomendados
          </h2>
          <p className="body-sm text-body-text">Total estimado con servicio incluido.</p>
        </div>
      </div>

      {query.isLoading ? (
        <ul aria-busy aria-label="Cargando" className={TRACK_CLASS}>
          {[1, 2, 3].map((i) => (
            <li key={i} className={ITEM_CLASS}>
              <Skeleton className="h-[236px] rounded-[24px]" />
            </li>
          ))}
        </ul>
      ) : (
        <ul className={TRACK_CLASS}>
          {products.map((p) => {
            const host = storeHost(p.productUrl);
            return (
              <li key={p.id} className={ITEM_CLASS}>
                <article className="flex h-full flex-col gap-4 rounded-[24px] border border-hairline bg-card p-4">
                  <div className="flex items-start justify-between gap-2">
                    <IconTile icon={sizeIcon(p.sizeCategory)} />
                    <Badge variant="secondary">{sizeLabel(p.sizeCategory)}</Badge>
                  </div>
                  <div className="min-w-0 space-y-0.5">
                    <h3 className="line-clamp-2 title-sm text-ink">{p.name}</h3>
                    {host && <p className="truncate caption text-body-text">{host}</p>}
                  </div>
                  <div className="mt-auto">
                    <p className="caption text-body-text">Total estimado</p>
                    <p className="number-display text-base text-ink">
                      {formatMoney(p.estimatedTotalAmount, p.estimatedPriceCurrency)}
                    </p>
                  </div>
                  <Button asChild variant="secondary" className="w-full">
                    <Link href={prefillHref(p)} aria-label={`Crear pedido: ${p.name}`}>
                      Crear pedido
                    </Link>
                  </Button>
                </article>
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}
