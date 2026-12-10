"use client";

import { Package, PackagePlus, Sparkles } from "lucide-react";
import { useState } from "react";
import { ListCard, ListRow } from "@/components/data/list-card";
import { ConfirmDialog } from "@/components/feedback/confirm-dialog";
import { EmptyState } from "@/components/feedback/empty-state";
import { ErrorState } from "@/components/feedback/error-state";
import { IconTile } from "@/components/feedback/icon-tile";
import { ListSkeleton } from "@/components/feedback/list-skeleton";
import { PackageIllustration } from "@/components/illustrations/spot";
import { FormActions, FormSection } from "@/components/layout/form-section";
import { PageContainer } from "@/components/layout/page-container";
import { PageHeader } from "@/components/layout/page-header";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useCreateRecommended, useDeactivateRecommended } from "@/features/admin/api";
import { formatMoney } from "@/features/admin/components/admin-format";
import { QueueSection } from "@/features/admin/components/admin-ui";
import { RecommendedProduct, useRecommendedProducts } from "@/features/catalog/api";
import { useCorridors } from "@/features/geography/api";
import { SIZE_UI, SizeCategory } from "@/features/orders/schemas";

/** «Retirar»: el producto deja de publicarse. La API no permite reactivarlo (ver deuda en docs/modulos/admin.md). */
function DeactivateDialog({ product }: { product: RecommendedProduct }) {
  const deactivate = useDeactivateRecommended();

  return (
    <ConfirmDialog
      trigger={
        <Button size="sm" variant="destructive">
          Retirar
        </Button>
      }
      title="Retirar producto recomendado"
      description="El producto deja de mostrarse en el catálogo. No se puede reactivar."
      details={[
        { label: "Producto", value: product.name },
        { label: "Tamaño", value: SIZE_UI[product.sizeCategory].label },
        {
          label: "Precio estimado",
          value: <span className="number-display text-sm font-semibold">{formatMoney(product.estimatedPriceAmount)}</span>,
        },
      ]}
      confirmLabel="Retirar producto"
      pendingLabel="Retirando…"
      destructive
      pending={deactivate.isPending}
      onConfirm={(close) => deactivate.mutate(product.id, { onSuccess: close })}
    />
  );
}

export default function AdminCurationPage() {
  const products = useRecommendedProducts();
  const corridors = useCorridors();
  const create = useCreateRecommended();

  const [name, setName] = useState("");
  const [url, setUrl] = useState("");
  const [price, setPrice] = useState("");
  const [size, setSize] = useState<SizeCategory>("MEDIUM");

  const origins = [...new Map((corridors.data ?? []).map((c) => [c.origin.id, c.origin])).values()];
  const [originId, setOriginId] = useState("");

  const canSubmit = name.length >= 2 && url.startsWith("http") && Number(price) > 0 && (originId || origins[0]);

  return (
    <PageContainer size="medium">
      <PageHeader title="Productos recomendados" />

      <form
        noValidate
        className="space-y-6"
        onSubmit={(event) => {
          event.preventDefault();
          if (!canSubmit || create.isPending) return;
          create.mutate(
            {
              name,
              productUrl: url,
              estimatedPriceAmount: Number(price),
              sizeCategory: size,
              originCountryId: originId || origins[0].id,
            },
            {
              onSuccess: () => {
                setName("");
                setUrl("");
                setPrice("");
              },
            },
          );
        }}
      >
        <FormSection title="Nuevo producto" icon={PackagePlus}>
          <div className="min-w-0 space-y-2 sm:col-span-2">
            <Label htmlFor="rec-name">Nombre</Label>
            <Input
              id="rec-name"
              placeholder="iPhone 15 Pro 256 GB"
              value={name}
              onChange={(e) => setName(e.target.value)}
            />
          </div>
          <div className="min-w-0 space-y-2 sm:col-span-2">
            <Label htmlFor="rec-url">Enlace del producto</Label>
            <Input
              id="rec-url"
              type="url"
              inputMode="url"
              placeholder="https://www.amazon.com/..."
              value={url}
              onChange={(e) => setUrl(e.target.value)}
            />
          </div>
          <div className="min-w-0 space-y-2">
            <Label htmlFor="rec-price">Precio estimado (USD)</Label>
            <Input
              id="rec-price"
              type="number"
              inputMode="decimal"
              min={0}
              step="0.01"
              placeholder="999.00"
              value={price}
              onChange={(e) => setPrice(e.target.value)}
              className="font-mono"
            />
          </div>
          <div className="flex min-w-0 flex-col gap-2">
            <Label htmlFor="rec-size">Tamaño</Label>
            <Select value={size} onValueChange={(v) => setSize(v as SizeCategory)}>
              <SelectTrigger id="rec-size">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {(Object.keys(SIZE_UI) as SizeCategory[]).map((k) => (
                  <SelectItem key={k} value={k}>
                    {SIZE_UI[k].label} · {SIZE_UI[k].examples}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="flex min-w-0 flex-col gap-2">
            <Label htmlFor="rec-origin">País de compra</Label>
            <Select value={originId || origins[0]?.id} onValueChange={setOriginId}>
              <SelectTrigger id="rec-origin">
                <SelectValue placeholder="Selecciona" />
              </SelectTrigger>
              <SelectContent>
                {origins.map((c) => (
                  <SelectItem key={c.id} value={c.id}>
                    {c.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </FormSection>
        <FormActions>
          <Button type="submit" disabled={!canSubmit || create.isPending}>
            {create.isPending ? "Publicando…" : "Publicar producto"}
          </Button>
        </FormActions>
      </form>

      <QueueSection title="Publicados" icon={Sparkles} count={products.data?.length}>
        {products.isLoading ? (
          <ListSkeleton rows={3} />
        ) : products.isError ? (
          <ErrorState title="No se pudieron cargar los productos" error={products.error} onRetry={() => void products.refetch()} />
        ) : (products.data ?? []).length === 0 ? (
          <EmptyState illustration={<PackageIllustration />} title="Sin productos recomendados" />
        ) : (
          <ListCard>
            {products.data?.map((p) => (
              <ListRow
                key={p.id}
                leading={<IconTile icon={Package} />}
                title={p.name}
                meta={SIZE_UI[p.sizeCategory].label}
                trailing={
                  <>
                    <span className="number-display text-base text-ink">{formatMoney(p.estimatedPriceAmount)}</span>
                    <DeactivateDialog product={p} />
                  </>
                }
              />
            ))}
          </ListCard>
        )}
      </QueueSection>
    </PageContainer>
  );
}
