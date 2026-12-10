"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { DollarSign, Percent, Wallet } from "lucide-react";
import { ListCard, ListRow } from "@/components/data/list-card";
import { StatCard } from "@/components/data/stat-card";
import { EmptyState } from "@/components/feedback/empty-state";
import { ErrorState } from "@/components/feedback/error-state";
import { ListSkeleton } from "@/components/feedback/list-skeleton";
import { PaymentIllustration } from "@/components/illustrations/spot";
import { PageContainer } from "@/components/layout/page-container";
import { PageHeader } from "@/components/layout/page-header";
import { OrderStatus, statusLabel } from "@/components/status/order-status";
import { OrderStatusBadge } from "@/components/status/order-status-badge";
import { Button } from "@/components/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { adminExports, useAdminOrders } from "@/features/admin/api";
import { flowCode, flowName, formatMoney, orderBadgeStatus } from "@/features/admin/components/admin-format";
import { TableCard } from "@/features/admin/components/admin-ui";
import { ExportCsvButton } from "@/features/admin/components/export-csv-button";
import { LoadMore } from "@/features/admin/components/load-more";
import { ORDER_FINANCE_COLUMNS } from "@/features/admin/exports";
import { flattenPages } from "@/features/admin/pagination";

const STATUSES: ("ALL" | OrderStatus)[] = [
  "ALL",
  "PENDING_ASSIGNMENT",
  "ASSIGNED",
  "SOURCING",
  "IN_TRANSIT",
  "READY_FOR_DELIVERY",
  "DELIVERED",
  "COMPLETED",
  "DISPUTED",
  "CANCELLED",
  "EXPIRED",
];

/** La tabla que nos dice a NOSOTROS: precio + viajero + comisión + total. */
export default function AdminMoneyPage() {
  const [status, setStatus] = useState<"ALL" | OrderStatus>("ALL");
  const orders = useAdminOrders(status === "ALL" ? undefined : status);

  const rows = useMemo(() => flattenPages(orders.data?.pages), [orders.data]);
  const totals = rows.reduce(
    (acc, o) => ({
      commission: acc.commission + o.platformFeeAmount,
      rewards: acc.rewards + o.travelerRewardAmount,
      volume: acc.volume + o.buyerTotalAmount,
    }),
    { commission: 0, rewards: 0, volume: 0 },
  );

  // Los totales suman solo lo cargado: con más páginas, la nota lo indica.
  const totalsHint = orders.hasNextPage
    ? `Suma de ${rows.length} pedidos cargados. Hay más sin cargar.`
    : `${rows.length} ${rows.length === 1 ? "pedido" : "pedidos"} del listado`;

  return (
    <PageContainer>
      <PageHeader
        title="Finanzas"
        description="Desglose por pedido: precio, pago al viajero, comisión y total."
        actions={
          <>
            <Select value={status} onValueChange={(v) => setStatus(v as "ALL" | OrderStatus)}>
              <SelectTrigger size="sm" aria-label="Estado" className="sm:w-56">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {STATUSES.map((s) => (
                  <SelectItem key={s} value={s}>
                    {s === "ALL" ? "Todos los estados" : statusLabel(s)}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            <ExportCsvButton
              load={() => adminExports.orders(status === "ALL" ? undefined : status)}
              columns={ORDER_FINANCE_COLUMNS}
              fileBase={status === "ALL" ? "finanzas" : `finanzas-${statusLabel(status)}`}
            />
          </>
        }
      />

      {orders.isPending ? (
        <div className="space-y-8">
          <div aria-busy aria-label="Cargando" className="grid gap-4 sm:grid-cols-3">
            {[1, 2, 3].map((i) => (
              <Skeleton key={i} className="h-[124px] w-full rounded-[24px]" />
            ))}
          </div>
          <ListSkeleton rows={5} />
        </div>
      ) : orders.isError && !orders.data ? (
        <ErrorState title="No se pudieron cargar los pedidos" error={orders.error} onRetry={() => void orders.refetch()} />
      ) : (
        <>
          <div className="grid gap-4 sm:grid-cols-3">
            <StatCard label="Comisión" value={formatMoney(totals.commission)} icon={Percent} hint={totalsHint} />
            <StatCard
              label="Pagos a viajeros"
              value={formatMoney(totals.rewards)}
              icon={Wallet}
              tone="neutral"
              hint={totalsHint}
            />
            <StatCard
              label="Volumen total"
              value={formatMoney(totals.volume)}
              icon={DollarSign}
              tone="neutral"
              hint={totalsHint}
            />
          </div>

          {rows.length === 0 ? (
            <EmptyState
              illustration={<PaymentIllustration />}
              title="Sin pedidos"
              description={
                status === "ALL" ? "No hay pedidos registrados." : `No hay pedidos en estado «${statusLabel(status)}».`
              }
              action={
                status !== "ALL" ? (
                  <Button variant="outline" onClick={() => setStatus("ALL")}>
                    Ver todos los estados
                  </Button>
                ) : undefined
              }
            />
          ) : (
            <>
              <TableCard className="hidden lg:block">
                <Table className="min-w-[900px]">
                  <TableHeader>
                    <TableRow>
                      <TableHead>Pedido</TableHead>
                      <TableHead>Flujo</TableHead>
                      <TableHead>Estado</TableHead>
                      <TableHead className="text-right">Precio</TableHead>
                      <TableHead className="text-right">Pago al viajero</TableHead>
                      <TableHead className="text-right">Comisión</TableHead>
                      <TableHead className="text-right">Total</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {rows.map((o) => (
                      <TableRow key={o.id}>
                        <TableCell className="max-w-[280px]">
                          <Link
                            href={`/admin/operacion/${o.id}`}
                            className="block truncate font-medium text-ink hover:text-primary hover:underline"
                          >
                            {o.productName}
                          </Link>
                          <p className="caption truncate text-body-text">{o.buyerEmail}</p>
                        </TableCell>
                        <TableCell className="whitespace-nowrap">
                          <span className="font-medium text-ink">{flowCode(o.flowType)}</span>{" "}
                          <span className="text-body-text">· {flowName(o.flowType)}</span>
                        </TableCell>
                        <TableCell>
                          <OrderStatusBadge status={orderBadgeStatus(o.status, o.fulfillmentStatus)} />
                        </TableCell>
                        <TableCell className="text-right">
                          <span className="number-display text-sm">{formatMoney(o.estimatedPriceAmount)}</span>
                        </TableCell>
                        <TableCell className="text-right">
                          <span className="number-display text-sm">{formatMoney(o.travelerRewardAmount)}</span>
                        </TableCell>
                        <TableCell className="text-right">
                          <span className="number-display text-sm">{formatMoney(o.platformFeeAmount)}</span>
                        </TableCell>
                        <TableCell className="text-right">
                          <span className="number-display text-sm font-semibold">
                            {formatMoney(o.buyerTotalAmount)}
                          </span>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </TableCard>
              <ListCard className="lg:hidden">
                {rows.map((o) => (
                  <ListRow
                    key={o.id}
                    title={
                      <Link href={`/admin/operacion/${o.id}`} className="hover:text-primary hover:underline">
                        {o.productName}
                      </Link>
                    }
                    meta={
                      <>
                        <span className="block truncate">{o.buyerEmail}</span>
                        <span className="block">
                          Precio <span className="number-display text-xs text-ink">{formatMoney(o.estimatedPriceAmount)}</span>
                          {" · "}Viajero{" "}
                          <span className="number-display text-xs text-ink">{formatMoney(o.travelerRewardAmount)}</span>
                          {" · "}Comisión{" "}
                          <span className="number-display text-xs text-ink">{formatMoney(o.platformFeeAmount)}</span>
                        </span>
                      </>
                    }
                    trailing={
                      <>
                        <OrderStatusBadge status={orderBadgeStatus(o.status, o.fulfillmentStatus)} />
                        <span className="number-display text-base font-semibold text-ink">
                          {formatMoney(o.buyerTotalAmount)}
                        </span>
                      </>
                    }
                  />
                ))}
              </ListCard>
              <LoadMore query={orders} loaded={rows.length} noun={["pedido cargado", "pedidos cargados"]} />
            </>
          )}
        </>
      )}
    </PageContainer>
  );
}
