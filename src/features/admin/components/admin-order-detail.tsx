"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { ClipboardCheck, History, Info, Receipt, Route } from "lucide-react";
import { DetailItem, DetailList } from "@/components/data/detail-list";
import { EmptyState } from "@/components/feedback/empty-state";
import { ErrorState } from "@/components/feedback/error-state";
import { SearchIllustration } from "@/components/illustrations/spot";
import { PageContainer } from "@/components/layout/page-container";
import { PageHeader } from "@/components/layout/page-header";
import { OrderStatusBadge } from "@/components/status/order-status-badge";
import { OrderTimeline } from "@/components/status/order-timeline";
import { OrderStatus } from "@/components/status/order-status";
import { StatusStepper } from "@/components/status/status-stepper";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Skeleton } from "@/components/ui/skeleton";
import { useAdminOrder, useDispatchToBuyer, useRegisterTracking } from "@/features/admin/api";
import { SIZE_UI, SizeCategory } from "@/features/orders/schemas";
import { ApiError } from "@/lib/api/types";
import {
  flowDescription,
  flowLabel,
  flowStepLabel,
  formatDateTime,
  formatMoney,
  orderBadgeStatus,
  orderStep,
} from "./admin-format";
import { SectionCard } from "./admin-ui";
import { CopyableValue } from "./copy-button";
import { HubReceptionDialog } from "./hub-reception-dialog";
import { ProcurementDialog } from "./procurement-dialog";
import { awaitingBuyerPayment, operatorAction } from "../operator-action";

const BACK = { href: "/admin/operacion", label: "Pedidos" };

function sizeLabel(size: string): string {
  return size in SIZE_UI ? SIZE_UI[size as SizeCategory].label : size;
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
  const registerTracking = useRegisterTracking();
  const dispatchToBuyer = useDispatchToBuyer();

  const [trackingNumber, setTrackingNumber] = useState("");

  const order = query.data;

  const actions = useMemo(() => {
    const action = order ? operatorAction(order) : null;
    return {
      canRegisterProcurement: action === "REGISTER_PROCUREMENT",
      canRegisterTracking: action === "REGISTER_TRACKING",
      canConfirmHubReception: action === "CONFIRM_HUB_RECEPTION",
      canDispatchToBuyer: action === "DISPATCH_TO_BUYER",
      awaitingBuyerPayment: order ? awaitingBuyerPayment(order) : false,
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
          <ErrorState title="No se pudo cargar el pedido" error={query.error} onRetry={() => void query.refetch()} />
        )}
      </PageContainer>
    );
  }

  const traveler = order.travelerName ?? order.travelerEmail ?? "Sin viajero asignado";
  const travelerEmail = order.travelerEmail;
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
            <OrderStatusBadge status={orderBadgeStatus(order.status, order.fulfillmentStatus)} />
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

          {actions.awaitingBuyerPayment && (
            <p className="body-sm text-body-text">
              Pago del comprador pendiente. La compra se registra cuando el pago esté confirmado.
            </p>
          )}

          {!isFlowA && !hasAnyAction && !actions.awaitingBuyerPayment && (
            <p className="body-sm text-body-text">Sin acciones disponibles en el estado actual.</p>
          )}

          {(actions.canRegisterProcurement || actions.canDispatchToBuyer || actions.canConfirmHubReception) && (
            <div className="flex flex-col gap-3 sm:flex-row sm:flex-wrap">
              {actions.canRegisterProcurement && <ProcurementDialog order={order} />}

              {actions.canDispatchToBuyer && (
                <Button
                  disabled={dispatchToBuyer.isPending}
                  onClick={() => dispatchToBuyer.mutate(order.id)}
                >
                  {dispatchToBuyer.isPending ? "Registrando…" : "Registrar despacho al comprador"}
                </Button>
              )}

              {actions.canConfirmHubReception && <HubReceptionDialog order={order} />}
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
            <DetailItem label="ID del pedido">
              <CopyableValue value={order.id} label="ID del pedido" mono />
            </DetailItem>
            <DetailItem label="Comprador">
              <CopyableValue value={order.buyerEmail} label="correo del comprador" />
            </DetailItem>
            <DetailItem label="Viajero">{traveler}</DetailItem>
            {travelerEmail && (
              <DetailItem label="Correo del viajero">
                <CopyableValue value={travelerEmail} label="correo del viajero" />
              </DetailItem>
            )}
            <DetailItem label="Flujo">
              {flowLabel(order.flowType)}
              {route && <span className="caption mt-0.5 block text-body-text">{route}</span>}
            </DetailItem>
            <DetailItem label="Estado actual">{flowStepLabel(orderStep(order.status, order.flowStep))}</DetailItem>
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
