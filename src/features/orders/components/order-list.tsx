"use client";

import { Plus } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { ListCard, ListRow } from "@/components/data/list-card";
import { EmptyState } from "@/components/feedback/empty-state";
import { ErrorState } from "@/components/feedback/error-state";
import { IconTile } from "@/components/feedback/icon-tile";
import { ListSkeleton } from "@/components/feedback/list-skeleton";
import { PackageIllustration, SearchIllustration } from "@/components/illustrations/spot";
import { OrderStatusBadge } from "@/components/status/order-status-badge";
import { Button } from "@/components/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useMyOrders } from "../hooks";
import {
  formatMoney,
  formatShortDate,
  listDisplayStatus,
  sizeIcon,
  sizeLabel,
} from "./order-format";

const STATUS_FILTERS = [
  { value: "ALL", label: "Todos los estados" },
  { value: "PENDING_ASSIGNMENT", label: "Buscando viajero" },
  { value: "ASSIGNED", label: "Asignados" },
  { value: "SOURCING", label: "En preparación" },
  { value: "IN_TRANSIT", label: "En camino" },
  { value: "READY_FOR_DELIVERY", label: "Por entregar" },
  { value: "DELIVERED", label: "Entregados" },
  { value: "COMPLETED", label: "Completados" },
  { value: "CANCELLED", label: "Cancelados" },
  { value: "EXPIRED", label: "Expirados" },
];

/** Listado de pedidos del comprador con filtro por estado y paginación por cursor. */
export function OrderList() {
  const [status, setStatus] = useState<string>("ALL");
  const query = useMyOrders(status === "ALL" ? undefined : status);

  const orders = query.data?.pages.flatMap((page) => page.items) ?? [];
  const filtered = status !== "ALL";
  // Sin pedidos y sin filtro aplicado, el filtro no aporta nada.
  const showFilter = filtered || !(query.isSuccess && orders.length === 0);

  return (
    <section aria-label="Pedidos" className="space-y-4">
      <div className={showFilter ? "flex items-center gap-3" : "hidden"}>
        <Select value={status} onValueChange={setStatus}>
          <SelectTrigger size="sm" aria-label="Filtrar por estado" className="sm:w-56">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {STATUS_FILTERS.map((f) => (
              <SelectItem key={f.value} value={f.value}>
                {f.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      {query.isLoading && <ListSkeleton rows={3} />}

      {query.isError && orders.length === 0 && (
        <ErrorState
          title="No se pudieron cargar los pedidos"
          error={query.error}
          onRetry={() => void query.refetch()}
        />
      )}

      {query.isSuccess && orders.length === 0 &&
        (filtered ? (
          <EmptyState
            illustration={<SearchIllustration />}
            title="Sin pedidos con este estado"
            description="Selecciona otro estado o consulta todos los pedidos."
            action={
              <Button variant="outline" onClick={() => setStatus("ALL")}>
                Ver todos los pedidos
              </Button>
            }
          />
        ) : (
          <EmptyState
            illustration={<PackageIllustration />}
            title="Sin pedidos"
            description="Crea un pedido con el enlace del producto en la tienda."
            action={
              <Button asChild>
                <Link href="/comprar/nuevo">
                  <Plus aria-hidden /> Nuevo pedido
                </Link>
              </Button>
            }
          />
        ))}

      {orders.length > 0 && (
        <>
          <ListCard>
            {orders.map((order) => (
              <ListRow
                key={order.id}
                href={`/comprar/${order.id}`}
                leading={<IconTile icon={sizeIcon(order.sizeCategory)} />}
                title={order.productName}
                meta={
                  <>
                    <span>Creado el {formatShortDate(order.createdAt)}</span>
                    <span aria-hidden> · </span>
                    <span>{sizeLabel(order.sizeCategory)}</span>
                  </>
                }
                trailing={
                  <>
                    <span className="number-display text-base text-ink">
                      {formatMoney(order.estimatedTotalAmount)}
                    </span>
                    <OrderStatusBadge
                      status={listDisplayStatus(order.status, order.fulfillmentStatus)}
                    />
                  </>
                }
              />
            ))}
          </ListCard>
          {query.hasNextPage && (
            <div className="flex justify-center">
              <Button
                variant="outline"
                className="max-sm:w-full"
                disabled={query.isFetchingNextPage}
                onClick={() => void query.fetchNextPage()}
              >
                {query.isFetchingNextPage ? "Cargando…" : "Cargar más"}
              </Button>
            </div>
          )}
        </>
      )}
    </section>
  );
}
