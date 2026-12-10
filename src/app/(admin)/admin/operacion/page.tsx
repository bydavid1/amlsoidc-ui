"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Suspense, useMemo, useState } from "react";
import { Package } from "lucide-react";
import { ListCard, ListRow } from "@/components/data/list-card";
import { EmptyState } from "@/components/feedback/empty-state";
import { ErrorState } from "@/components/feedback/error-state";
import { IconTile } from "@/components/feedback/icon-tile";
import { ListSkeleton } from "@/components/feedback/list-skeleton";
import { PackageIllustration, SearchIllustration } from "@/components/illustrations/spot";
import { PageContainer } from "@/components/layout/page-container";
import { PageHeader } from "@/components/layout/page-header";
import { OrderStatusBadge } from "@/components/status/order-status-badge";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import {
  AdminOrder,
  useAdminOrders,
  useDispatchToBuyer,
  useRegisterTracking,
} from "@/features/admin/api";
import {
  flowCode,
  flowName,
  flowStepLabel,
  formatDate,
  orderBadgeStatus,
  orderStep,
} from "@/features/admin/components/admin-format";
import { TableCard } from "@/features/admin/components/admin-ui";
import { HubReceptionDialog } from "@/features/admin/components/hub-reception-dialog";
import { LoadMore } from "@/features/admin/components/load-more";
import { ProcurementDialog } from "@/features/admin/components/procurement-dialog";
import {
  awaitingBuyerPayment,
  operatorAction,
  type OperatorActionKind,
} from "@/features/admin/operator-action";
import { flattenPages, loadedCountLabel } from "@/features/admin/pagination";

function travelerLabel(order: AdminOrder): string {
  if (order.travelerName) return order.travelerName;
  if (order.travelerEmail) return order.travelerEmail;
  return "Sin viajero";
}

/** Acción de Operaciones en la cola: regla en `features/admin/operator-action.ts`. */
function actionFor(order: AdminOrder): OperatorActionKind | null {
  return operatorAction(order);
}

function TrackingDialog({ orderId }: { orderId: string }) {
  const [open, setOpen] = useState(false);
  const [trackingNumber, setTrackingNumber] = useState("");
  const registerTracking = useRegisterTracking();

  const disabled = registerTracking.isPending || trackingNumber.trim().length < 3;
  const inputId = `tracking-${orderId}`;

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button size="sm">Registrar guía</Button>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Registrar guía</DialogTitle>
          <DialogDescription>Número de guía del envío de la tienda.</DialogDescription>
        </DialogHeader>
        <form
          className="space-y-5"
          onSubmit={(event) => {
            event.preventDefault();
            const value = trackingNumber.trim();
            if (value.length < 3) return;
            registerTracking.mutate(
              { orderId, trackingNumber: value },
              {
                onSuccess: () => {
                  setTrackingNumber("");
                  setOpen(false);
                },
              },
            );
          }}
        >
          <div className="space-y-2">
            <Label htmlFor={inputId}>Número de guía</Label>
            <Input
              id={inputId}
              value={trackingNumber}
              onChange={(event) => setTrackingNumber(event.target.value)}
              placeholder="1Z999AA10123456784"
              autoComplete="off"
            />
          </div>
          <DialogFooter>
            <DialogClose asChild>
              <Button type="button" variant="outline">
                Cancelar
              </Button>
            </DialogClose>
            <Button type="submit" disabled={disabled}>
              {registerTracking.isPending ? "Registrando…" : "Registrar guía"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

function ActionCell({ order }: { order: AdminOrder }) {
  const dispatchToBuyer = useDispatchToBuyer();
  const action = actionFor(order);

  if (!action) {
    if (awaitingBuyerPayment(order)) {
      return <span className="caption text-body-text">Pago del comprador pendiente</span>;
    }
    return (
      <span className="text-muted-foreground">
        <span aria-hidden>—</span>
        <span className="sr-only">Sin acción</span>
      </span>
    );
  }

  if (action === "REGISTER_PROCUREMENT") {
    return <ProcurementDialog order={order} size="sm" />;
  }

  if (action === "REGISTER_TRACKING") {
    return <TrackingDialog orderId={order.id} />;
  }

  if (action === "CONFIRM_HUB_RECEPTION") {
    return <HubReceptionDialog order={order} size="sm" triggerLabel="Confirmar recepción" />;
  }

  return (
    <Button
      size="sm"
      disabled={dispatchToBuyer.isPending}
      onClick={() => dispatchToBuyer.mutate(order.id)}
    >
      {dispatchToBuyer.isPending ? "Registrando…" : "Registrar despacho"}
    </Button>
  );
}

function OperationRow({ order }: { order: AdminOrder }) {
  const badgeStatus = orderBadgeStatus(order.status, order.fulfillmentStatus);
  const detailHref = `/admin/operacion/${order.id}`;

  return (
    <TableRow>
      <TableCell className="max-w-[220px]">
        <Link
          href={detailHref}
          className="block truncate font-medium text-ink hover:text-primary hover:underline"
        >
          {order.productName}
        </Link>
        <p className="caption truncate text-body-text" title={flowName(order.flowType)}>
          Flujo {flowCode(order.flowType)} · {formatDate(order.createdAt)}
        </p>
      </TableCell>
      <TableCell className="max-w-[180px] truncate text-body-text">{order.buyerEmail}</TableCell>
      <TableCell className="max-w-[130px] truncate text-body-text">{travelerLabel(order)}</TableCell>
      <TableCell>
        <div className="flex flex-col items-start gap-1">
          <OrderStatusBadge status={badgeStatus} />
          {orderStep(order.status, order.flowStep) !== badgeStatus && (
            <span className="caption text-body-text">{flowStepLabel(order.flowStep)}</span>
          )}
        </div>
      </TableCell>
      <TableCell className="text-right">
        <ActionCell order={order} />
      </TableCell>
    </TableRow>
  );
}

/** Fila del listado en pantallas sin espacio para la tabla. */
function OperationListRow({ order }: { order: AdminOrder }) {
  const badgeStatus = orderBadgeStatus(order.status, order.fulfillmentStatus);
  const detailHref = `/admin/operacion/${order.id}`;

  return (
    <ListRow
      leading={<IconTile icon={Package} />}
      title={
        <Link href={detailHref} className="hover:text-primary hover:underline">
          {order.productName}
        </Link>
      }
      meta={
        <>
          <span className="block truncate">{order.buyerEmail}</span>
          <span className="block truncate">
            {travelerLabel(order)} · Flujo {flowCode(order.flowType)} · {formatDate(order.createdAt)}
          </span>
        </>
      }
      trailing={
        <>
          <OrderStatusBadge status={badgeStatus} />
          {(actionFor(order) || awaitingBuyerPayment(order)) && <ActionCell order={order} />}
        </>
      }
      className="items-start"
    />
  );
}

/** `?accion=pendiente` (enlace desde Inicio) abre la cola filtrada por acción pendiente. */
function initialActionFilter(value: string | null): "ALL" | "PENDING" | "NONE" {
  return value === "pendiente" ? "PENDING" : "ALL";
}

export default function AdminOperationsRoute() {
  // useSearchParams exige un límite de Suspense para el prerender de Next.
  return (
    <Suspense fallback={<PageContainer><ListSkeleton rows={6} /></PageContainer>}>
      <AdminOperationsPage />
    </Suspense>
  );
}

function AdminOperationsPage() {
  const searchParams = useSearchParams();
  const orders = useAdminOrders();
  const rows = useMemo(() => flattenPages(orders.data?.pages), [orders.data]);
  const hasMore = orders.hasNextPage;

  const [flowFilter, setFlowFilter] = useState<"ALL" | "A" | "B" | "C">("ALL");
  const [stepFilter, setStepFilter] = useState("ALL");
  const [actionFilter, setActionFilter] = useState<"ALL" | "PENDING" | "NONE">(() =>
    initialActionFilter(searchParams.get("accion")),
  );

  const stepOptions = useMemo(() => {
    const values = new Set<string>();
    for (const order of rows) {
      values.add(orderStep(order.status, order.flowStep));
    }
    return Array.from(values).sort();
  }, [rows]);

  const filteredRows = useMemo(() => {
    return rows.filter((order) => {
      const flow = flowCode(order.flowType);
      const action = actionFor(order);

      if (flowFilter !== "ALL" && flow !== flowFilter) return false;
      if (stepFilter !== "ALL" && orderStep(order.status, order.flowStep) !== stepFilter) return false;
      if (actionFilter === "PENDING" && !action) return false;
      if (actionFilter === "NONE" && action) return false;
      return true;
    });
  }, [rows, flowFilter, stepFilter, actionFilter]);

  const hasFilters = flowFilter !== "ALL" || stepFilter !== "ALL" || actionFilter !== "ALL";
  const pendingCount = useMemo(() => rows.filter((order) => actionFor(order)).length, [rows]);

  function clearFilters() {
    setFlowFilter("ALL");
    setStepFilter("ALL");
    setActionFilter("ALL");
  }

  return (
    <PageContainer>
      <PageHeader title="Pedidos" description="Cola operativa con las acciones disponibles por flujo y estado." />

      <div className="space-y-4">
        <div className="flex flex-col gap-3 lg:flex-row lg:flex-wrap lg:items-center lg:justify-between">
          <div className="grid gap-3 sm:grid-cols-3 lg:flex lg:flex-wrap">
            <Select value={flowFilter} onValueChange={(value) => setFlowFilter(value as typeof flowFilter)}>
              <SelectTrigger size="sm" aria-label="Flujo" className="lg:w-52">
                <SelectValue placeholder="Flujo" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="ALL">Todos los flujos</SelectItem>
                <SelectItem value="A">Flujo A · {flowName("TRAVELER_PURCHASES_PRODUCT")}</SelectItem>
                <SelectItem value="B">Flujo B · {flowName("BRINGO_PURCHASES_DIRECT_DELIVERY")}</SelectItem>
                <SelectItem value="C">Flujo C · {flowName("BRINGO_PURCHASES_HUB_DELIVERY")}</SelectItem>
              </SelectContent>
            </Select>

            <Select value={stepFilter} onValueChange={setStepFilter}>
              <SelectTrigger size="sm" aria-label="Estado" className="lg:w-52">
                <SelectValue placeholder="Estado" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="ALL">Todos los estados</SelectItem>
                {stepOptions.map((step) => (
                  <SelectItem key={step} value={step}>
                    {flowStepLabel(step)}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>

            <Select
              value={actionFilter}
              onValueChange={(value) => setActionFilter(value as typeof actionFilter)}
            >
              <SelectTrigger size="sm" aria-label="Acción pendiente" className="lg:w-52">
                <SelectValue placeholder="Acción pendiente" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="ALL">Con y sin acción</SelectItem>
                <SelectItem value="PENDING">Con acción pendiente</SelectItem>
                <SelectItem value="NONE">Sin acción pendiente</SelectItem>
              </SelectContent>
            </Select>
          </div>
          {orders.data && (
            <p className="caption text-body-text">
              <span className="number-display text-sm text-ink">{filteredRows.length}</span> de{" "}
              <span className="number-display text-sm text-ink">{loadedCountLabel(rows.length, hasMore)}</span>{" "}
              pedidos ·{" "}
              <span className="number-display text-sm text-ink">{pendingCount}</span> con acción pendiente
            </p>
          )}
        </div>

        {orders.isPending ? (
          <ListSkeleton rows={6} />
        ) : orders.isError && !orders.data ? (
          <ErrorState
            title="No se pudieron cargar los pedidos"
            error={orders.error}
            onRetry={() => void orders.refetch()}
          />
        ) : rows.length === 0 ? (
          <EmptyState
            illustration={<PackageIllustration />}
            title="Sin pedidos"
            description="No hay pedidos registrados."
          />
        ) : filteredRows.length === 0 ? (
          <EmptyState
            illustration={<SearchIllustration />}
            title="Sin resultados"
            description={
              hasMore
                ? "Ningún pedido cargado coincide con los filtros. Hay más pedidos sin cargar."
                : "Ningún pedido coincide con los filtros seleccionados."
            }
            action={
              <>
                {hasMore && (
                  <Button
                    variant="outline"
                    disabled={orders.isFetchingNextPage}
                    onClick={() => void orders.fetchNextPage()}
                  >
                    {orders.isFetchingNextPage ? "Cargando…" : "Cargar más"}
                  </Button>
                )}
                {hasFilters && (
                  <Button variant="outline" onClick={clearFilters}>
                    Limpiar filtros
                  </Button>
                )}
              </>
            }
          />
        ) : (
          <>
            <TableCard className="hidden lg:block">
              <Table className="min-w-[860px]">
                <TableHeader>
                  <TableRow>
                    <TableHead>Pedido</TableHead>
                    <TableHead>Comprador</TableHead>
                    <TableHead>Viajero</TableHead>
                    <TableHead>Estado</TableHead>
                    <TableHead className="text-right">Acciones</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {filteredRows.map((order) => (
                    <OperationRow key={order.id} order={order} />
                  ))}
                </TableBody>
              </Table>
            </TableCard>
            <ListCard className="lg:hidden">
              {filteredRows.map((order) => (
                <OperationListRow key={order.id} order={order} />
              ))}
            </ListCard>
          </>
        )}

        {orders.data && filteredRows.length > 0 && (
          <LoadMore query={orders} loaded={rows.length} noun={["pedido cargado", "pedidos cargados"]} />
        )}
      </div>
    </PageContainer>
  );
}
