"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { ClipboardCheck, History, Info, Receipt, Route, Star } from "lucide-react";
import { DetailItem, DetailList } from "@/components/data/detail-list";
import { EmptyState } from "@/components/feedback/empty-state";
import { ErrorState } from "@/components/feedback/error-state";
import { SearchIllustration } from "@/components/illustrations/spot";
import { PageContainer } from "@/components/layout/page-container";
import { PageHeader } from "@/components/layout/page-header";
import { OrderStatusBadge } from "@/components/status/order-status-badge";
import { OrderTimeline } from "@/components/status/order-timeline";
import { OrderStatus, statusLabel } from "@/components/status/order-status";
import { StatusStepper } from "@/components/status/status-stepper";
import { Alert, AlertDescription } from "@/components/ui/alert";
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
import { Skeleton } from "@/components/ui/skeleton";
import {
  useAdminOrder,
  useConfirmHubReception,
  useDispatchToBuyer,
  useRegisterProcurement,
  useRegisterTracking,
} from "@/features/admin/api";
import { SIZE_UI, SizeCategory } from "@/features/orders/schemas";
import { ApiError } from "@/lib/api/types";
import { cn } from "@/lib/utils";
import { flowDescription, flowLabel, formatDateTime, formatMoney } from "./admin-format";
import { SectionCard } from "./admin-ui";

const BACK = { href: "/admin/operacion", label: "Pedidos" };

function sizeLabel(size: string): string {
  return size in SIZE_UI ? SIZE_UI[size as SizeCategory].label : size;
}

function HubReceptionDialog({ orderId, productName }: { orderId: string; productName: string }) {
  const [open, setOpen] = useState(false);
  const [score, setScore] = useState(0);
  const confirm = useConfirmHubReception();

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button>Confirmar recepción en hub</Button>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Confirmar recepción en hub</DialogTitle>
          <DialogDescription>{productName}</DialogDescription>
        </DialogHeader>
        <Alert variant="info">
          <Info />
          <AlertDescription>
            El pedido pasa a «{statusLabel("READY_FOR_DELIVERY")}» y se libera el pago al viajero.
          </AlertDescription>
        </Alert>
        <fieldset className="space-y-2">
          <legend className="text-sm font-medium text-ink">Calificación del viajero (opcional)</legend>
          <div className="flex gap-1">
            {[1, 2, 3, 4, 5].map((v) => (
              <button
                key={v}
                type="button"
                aria-label={`${v} de 5`}
                aria-pressed={score >= v}
                onClick={() => setScore(v === score ? 0 : v)}
                className="inline-flex size-11 items-center justify-center rounded-full outline-none transition-colors hover:bg-surface-soft focus-visible:ring-4 focus-visible:ring-primary/20"
              >
                <Star
                  aria-hidden
                  className={cn(
                    "size-7",
                    score >= v ? "fill-accent-yellow text-accent-yellow" : "text-hairline",
                  )}
                />
              </button>
            ))}
          </div>
        </fieldset>
        <DialogFooter>
          <DialogClose asChild>
            <Button variant="outline">Cancelar</Button>
          </DialogClose>
          <Button
            disabled={confirm.isPending}
            onClick={() =>
              confirm.mutate(
                { orderId, travelerScore: score || undefined },
                { onSuccess: () => setOpen(false) },
              )
            }
          >
            {confirm.isPending ? "Confirmando…" : "Confirmar recepción"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

function DetailSkeleton() {
  return (
    <PageContainer size="medium">
      <div aria-busy aria-label="Cargando" className="space-y-8">
        <div className="space-y-3">
          <Skeleton className="h-5 w-24" />
          <Skeleton className="h-9 w-2/3 max-w-sm" />
          <Skeleton className="h-5 w-48" />
        </div>
        <Skeleton className="h-40 w-full rounded-[24px]" />
        <Skeleton className="h-48 w-full rounded-[24px]" />
      </div>
    </PageContainer>
  );
}

export function AdminOrderDetail({ orderId }: { orderId: string }) {
  const query = useAdminOrder(orderId);
  const registerProcurement = useRegisterProcurement();
  const registerTracking = useRegisterTracking();
  const dispatchToBuyer = useDispatchToBuyer();

  const [trackingNumber, setTrackingNumber] = useState("");

  const order = query.data;

  const actions = useMemo(() => {
    if (!order) {
      return {
        canRegisterProcurement: false,
        canRegisterTracking: false,
        canConfirmHubReception: false,
        canDispatchToBuyer: false,
      };
    }

    const isFlowBOrC =
      order.flowType === "BRINGO_PURCHASES_DIRECT_DELIVERY" ||
      order.flowType === "BRINGO_PURCHASES_HUB_DELIVERY";

    const inSourcingWindow = order.status === "ASSIGNED" || order.status === "SOURCING";

    return {
      canRegisterProcurement:
        isFlowBOrC && inSourcingWindow && order.fulfillmentStatus === "AWAITING_PURCHASE",
      canRegisterTracking: isFlowBOrC && inSourcingWindow && order.fulfillmentStatus === "PURCHASED",
      canConfirmHubReception:
        order.flowType === "BRINGO_PURCHASES_HUB_DELIVERY" &&
        order.status === "IN_TRANSIT" &&
        order.fulfillmentStatus === "RECEIVED_BY_TRAVELER",
      canDispatchToBuyer:
        order.flowType === "BRINGO_PURCHASES_HUB_DELIVERY" &&
        order.status === "READY_FOR_DELIVERY" &&
        order.fulfillmentStatus === "HUB_RECEIVED_BY_BRINGO",
    };
  }, [order]);

  if (query.isLoading) {
    return <DetailSkeleton />;
  }

  if (query.isError || !order) {
    const notFound = query.error instanceof ApiError && query.error.status === 404;
    return (
      <PageContainer size="medium">
        <PageHeader back={BACK} title="Pedido" />
        {notFound || !query.isError ? (
          <EmptyState
            illustration={<SearchIllustration />}
            title="Pedido no encontrado"
            description="El pedido no existe o fue eliminado."
            action={
              <Button asChild variant="outline">
                <Link href={BACK.href}>Ver pedidos</Link>
              </Button>
            }
          />
        ) : (
          <ErrorState title="No se pudo cargar el pedido" onRetry={() => void query.refetch()} />
        )}
      </PageContainer>
    );
  }

  const traveler = order.travelerName ?? order.travelerEmail ?? "Sin viajero asignado";
  const isFlowA = order.flowType === "TRAVELER_PURCHASES_PRODUCT";
  const hasAnyAction =
    actions.canRegisterProcurement ||
    actions.canRegisterTracking ||
    actions.canConfirmHubReception ||
    actions.canDispatchToBuyer;
  const route = flowDescription(order.flowType);

  return (
    <PageContainer size="medium">
      <PageHeader
        back={BACK}
        title={order.productName}
        description={
          <span className="flex flex-wrap items-center gap-x-3 gap-y-2">
            <OrderStatusBadge status={order.fulfillmentStatus ?? order.status} />
            <span>{flowLabel(order.flowType)}</span>
          </span>
        }
      />

      <SectionCard title="Progreso" icon={Route}>
        <StatusStepper status={order.status as OrderStatus} fulfillmentStatus={order.fulfillmentStatus} />
      </SectionCard>

      <SectionCard title="Acciones operativas" icon={ClipboardCheck}>
        <div className="space-y-4">
          {isFlowA && (
            <Alert variant="neutral">
              <Info />
              <AlertDescription>
                Flujo A: solo lectura para Operaciones. La compra y los pasos logísticos los registra el
                viajero.
              </AlertDescription>
            </Alert>
          )}

          {!isFlowA && !hasAnyAction && (
            <p className="body-sm text-body-text">Sin acciones disponibles en el estado actual.</p>
          )}

          {(actions.canRegisterProcurement || actions.canDispatchToBuyer || actions.canConfirmHubReception) && (
            <div className="flex flex-col gap-3 sm:flex-row sm:flex-wrap">
              {actions.canRegisterProcurement && (
                <Button
                  disabled={registerProcurement.isPending}
                  onClick={() => registerProcurement.mutate(order.id)}
                >
                  {registerProcurement.isPending ? "Registrando…" : "Registrar compra"}
                </Button>
              )}

              {actions.canDispatchToBuyer && (
                <Button
                  disabled={dispatchToBuyer.isPending}
                  onClick={() => dispatchToBuyer.mutate(order.id)}
                >
                  {dispatchToBuyer.isPending ? "Registrando…" : "Registrar despacho al comprador"}
                </Button>
              )}

              {actions.canConfirmHubReception && (
                <HubReceptionDialog orderId={order.id} productName={order.productName} />
              )}
            </div>
          )}

          {actions.canRegisterTracking && (
            <form
              className="space-y-2"
              onSubmit={(event) => {
                event.preventDefault();
                const value = trackingNumber.trim();
                if (!value) return;
                registerTracking.mutate(
                  { orderId: order.id, trackingNumber: value },
                  { onSuccess: () => setTrackingNumber("") },
                );
              }}
            >
              <Label htmlFor="tracking-number">Número de guía</Label>
              <div className="flex flex-col gap-3 sm:flex-row">
                <Input
                  id="tracking-number"
                  value={trackingNumber}
                  onChange={(event) => setTrackingNumber(event.target.value)}
                  placeholder="1Z999AA10123456784"
                  autoComplete="off"
                  className="sm:max-w-sm"
                />
                <Button
                  type="submit"
                  size="lg"
                  disabled={registerTracking.isPending || trackingNumber.trim().length < 3}
                >
                  {registerTracking.isPending ? "Registrando…" : "Registrar guía"}
                </Button>
              </div>
            </form>
          )}
        </div>
      </SectionCard>

      <div className="grid gap-6 lg:grid-cols-2">
        <SectionCard title="Datos del pedido" icon={Info}>
          <DetailList>
            <DetailItem label="Comprador">{order.buyerEmail}</DetailItem>
            <DetailItem label="Viajero">{traveler}</DetailItem>
            <DetailItem label="Flujo">
              {flowLabel(order.flowType)}
              {route && <span className="caption mt-0.5 block text-body-text">{route}</span>}
            </DetailItem>
            <DetailItem label="Estado actual">{statusLabel(order.flowStep)}</DetailItem>
            <DetailItem label="Tamaño">{sizeLabel(order.sizeCategory)}</DetailItem>
            <DetailItem label="Fecha de creación">{formatDateTime(order.createdAt)}</DetailItem>
          </DetailList>
        </SectionCard>

        <SectionCard title="Desglose" icon={Receipt}>
          <DetailList>
            <DetailItem label="Precio estimado">
              <span className="number-display text-sm">{formatMoney(order.estimatedPriceAmount)}</span>
            </DetailItem>
            <DetailItem label="Pago al viajero">
              <span className="number-display text-sm">{formatMoney(order.travelerRewardAmount)}</span>
            </DetailItem>
            <DetailItem label="Comisión">
              <span className="number-display text-sm">{formatMoney(order.platformFeeAmount)}</span>
            </DetailItem>
            <DetailItem label="Total del comprador">
              <span className="number-display text-sm font-semibold">
                {formatMoney(order.buyerTotalAmount)}
              </span>
            </DetailItem>
          </DetailList>
        </SectionCard>
      </div>

      <SectionCard title="Historial" icon={History}>
        {order.timeline.length === 0 ? (
          <p className="body-sm text-body-text">Sin eventos registrados.</p>
        ) : (
          <OrderTimeline entries={order.timeline} />
        )}
      </SectionCard>
    </PageContainer>
  );
}
