"use client";

import {
  ArrowRight,
  CircleCheck,
  ExternalLink,
  Flag,
  History,
  ListChecks,
  ReceiptText,
  Star,
  UserRound,
  XCircle,
} from "lucide-react";
import Link from "next/link";
import { DetailItem, DetailList } from "@/components/data/detail-list";
import { EmptyState } from "@/components/feedback/empty-state";
import { ErrorState } from "@/components/feedback/error-state";
import { IconTile } from "@/components/feedback/icon-tile";
import { SearchIllustration } from "@/components/illustrations/spot";
import { PageHeader } from "@/components/layout/page-header";
import { SupportButton } from "@/components/layout/support-button";
import { OrderStatusBadge } from "@/components/status/order-status-badge";
import { OrderTimeline } from "@/components/status/order-timeline";
import { StatusStepper } from "@/components/status/status-stepper";
import { buyerActions, OrderStatus } from "@/components/status/order-status";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { useCities, useCorridors } from "@/features/geography/api";
import { ReportIssueDialog } from "@/features/incidents/report-issue-dialog";
import { usePayment } from "@/features/payments/api";
import { PaymentCard } from "@/features/payments/components/payment-card";
import { RatingDialog } from "@/features/ratings/rating-dialog";
import { ApiError } from "@/lib/api/types";
import { formatDay } from "@/lib/dates";
import { ACTIVE_ORDER_STATUSES, useCancelOrder, useConfirmDelivery, useOrder } from "../hooks";
import { buyerNextStep } from "../next-step";
import { repeatOrderHref } from "../order-prefill";
import { CancelOrderDialog } from "./cancel-order-dialog";
import { NextStepCard, NextStepSkeleton } from "./next-step-card";
import {
  formatLongDate,
  formatMoney,
  LONG_DATE_PATTERN,
  formatShortDate,
  sizeLabel,
  storeHost,
} from "./order-format";
import { SizeIcon } from "./size-icon";

/** Card de sección del detalle: icono, título y contenido. */
function DetailCard({
  title,
  icon,
  aside,
  children,
}: {
  title: string;
  icon: React.ComponentProps<typeof IconTile>["icon"];
  aside?: React.ReactNode;
  children: React.ReactNode;
}) {
  return (
    <section className="rounded-[24px] border border-hairline bg-card p-5 sm:p-6">
      <div className="mb-4 flex items-center gap-3">
        <IconTile icon={icon} size="sm" />
        <h2 className="title-md text-ink">{title}</h2>
        {aside && <div className="ml-auto">{aside}</div>}
      </div>
      {children}
    </section>
  );
}

function OrderDetailSkeleton() {
  return (
    <div aria-busy aria-label="Cargando pedido" className="space-y-8">
      <div className="space-y-3">
        <Skeleton className="h-5 w-24" />
        <Skeleton className="h-8 w-3/4 max-w-md" />
        <Skeleton className="h-7 w-40 rounded-full" />
      </div>
      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_360px]">
        <div className="space-y-6 lg:col-start-2 lg:row-start-1">
          <Skeleton className="h-48 w-full rounded-[24px]" />
          <Skeleton className="h-72 w-full rounded-[24px]" />
        </div>
        <div className="space-y-6 lg:col-start-1 lg:row-start-1">
          <Skeleton className="h-80 w-full rounded-[24px]" />
          <Skeleton className="h-40 w-full rounded-[24px]" />
        </div>
      </div>
    </div>
  );
}

export function OrderDetail({ orderId }: { orderId: string }) {
  const query = useOrder(orderId, { poll: true });
  const active = !query.data || ACTIVE_ORDER_STATUSES.has(query.data.status);
  // El pago se consulta en todos los estados: un viaje cancelado devuelve el
  // pedido a pendiente sin tocar el pago, y un cancelado puede tener reembolso.
  const payment = usePayment(orderId, { enabled: query.isSuccess, poll: active });
  const confirmDelivery = useConfirmDelivery();
  const cancelOrder = useCancelOrder();
  // Solo para mostrar nombres de ruta y ciudad (catálogos públicos, en caché).
  const corridors = useCorridors();
  const cities = useCities(query.data?.destinationCountryId ?? null);

  if (query.isLoading) return <OrderDetailSkeleton />;

  if (query.isError || !query.data) {
    const notFound =
      !query.isError || (query.error instanceof ApiError && query.error.status === 404);
    return (
      <div className="space-y-8">
        <PageHeader back={{ href: "/comprar", label: "Pedidos" }} title="Pedido" />
        {notFound ? (
          <EmptyState
            illustration={<SearchIllustration />}
            title="Pedido no encontrado"
            description="El pedido no existe o no pertenece a tu cuenta."
            action={
              <Button asChild>
                <Link href="/comprar">Ver pedidos</Link>
              </Button>
            }
          />
        ) : (
          <ErrorState
            title="No se pudo cargar el pedido"
            error={query.error}
            onRetry={() => void query.refetch()}
          />
        )}
      </div>
    );
  }

  const order = query.data;
  const status = order.status as OrderStatus;
  const busy = confirmDelivery.isPending || cancelOrder.isPending;

  const nextStep = buyerNextStep({
    status: order.status,
    flow: order.fulfillmentType,
    fulfillmentStatus: order.fulfillmentStatus,
    paymentStatus: payment.data?.status ?? null,
    neededBy: order.neededBy,
  });

  // La acción de «Siguiente paso» no se repite en el resumen.
  const canConfirmDelivery =
    buyerActions.canConfirmDelivery(status) && nextStep.action !== "confirm-delivery";
  const canRate = buyerActions.canRate(status) && nextStep.action !== "rate";
  const canCancel = buyerActions.canCancel(status, order.fulfillmentStatus);
  const canReportIssue = buyerActions.canReportIssue(status);
  const hasActions = canConfirmDelivery || canRate || canCancel || canReportIssue;
  const serviceAmount = Math.max(0, order.estimatedTotalAmount - order.estimatedPriceAmount);

  const corridor = corridors.data?.find(
    (c) => c.origin.id === order.originCountryId && c.destination.id === order.destinationCountryId,
  );
  const city = cities.data?.find((c) => c.id === order.destinationCityId);
  const host = storeHost(order.productUrl);
  const currency = order.estimatedPriceCurrency;

  return (
    <div className="space-y-8">
      <PageHeader
        back={{ href: "/comprar", label: "Pedidos" }}
        title={order.productName}
        description={
          <span className="flex flex-wrap items-center gap-x-3 gap-y-2">
            <OrderStatusBadge status={order.displayStatus} />
            <span className="body-sm">Creado el {formatShortDate(order.createdAt)}</span>
          </span>
        }
      />

      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_360px] lg:items-start">
        {/* Estado y acciones: primero en móvil, columna derecha en escritorio */}
        <div className="space-y-6 lg:col-start-2 lg:row-start-1">
          {payment.isLoading ? (
            <NextStepSkeleton />
          ) : (
            <NextStepCard
              orderId={order.id}
              step={nextStep}
              repeatHref={repeatOrderHref(order)}
              confirmPending={confirmDelivery.isPending}
              disabled={busy}
              onConfirmDelivery={() => confirmDelivery.mutate(order.id)}
            />
          )}

          <section
            aria-labelledby="order-summary-title"
            className="space-y-5 rounded-[24px] border border-hairline bg-card p-5 sm:p-6"
          >
            <div className="space-y-1">
              <h2 id="order-summary-title" className="body-sm text-body-text">
                Total estimado
              </h2>
              <p className="number-display text-3xl text-ink">
                {formatMoney(order.estimatedTotalAmount, currency)}{" "}
                <span className="text-base text-body-text">{currency}</span>
              </p>
            </div>

            {/* Servicio de entrega = total − precio: el comprador conoce ambos; nunca el reparto interno */}
            <dl className="space-y-2">
              <div className="flex items-baseline justify-between gap-4">
                <dt className="body-sm text-body-text">Precio del producto</dt>
                <dd className="number-display text-sm text-ink">
                  {formatMoney(order.estimatedPriceAmount, currency)}
                </dd>
              </div>
              <div className="flex items-baseline justify-between gap-4">
                <dt className="body-sm text-body-text">Servicio de entrega</dt>
                <dd className="number-display text-sm text-ink">{formatMoney(serviceAmount, currency)}</dd>
              </div>
            </dl>

            <PaymentCard payment={payment.data} />

            {/* acciones disponibles SEGÚN el estado real (la máquina vive en el backend) */}
            {hasActions && (
              <div className="space-y-3 border-t border-hairline-soft pt-5">
                {canConfirmDelivery && (
                  <Button
                    size="lg"
                    className="w-full"
                    disabled={busy}
                    onClick={() => confirmDelivery.mutate(order.id)}
                  >
                    <CircleCheck aria-hidden />
                    {confirmDelivery.isPending ? "Confirmando…" : "Confirmar entrega"}
                  </Button>
                )}
                {canRate && (
                  <RatingDialog
                    orderId={order.id}
                    title="Calificar pedido"
                    trigger={
                      <Button size="lg" className="w-full">
                        <Star aria-hidden /> Calificar pedido
                      </Button>
                    }
                  />
                )}
                {canReportIssue && (
                  <ReportIssueDialog
                    orderId={order.id}
                    trigger={
                      <Button variant="outline" className="w-full" disabled={busy}>
                        <Flag aria-hidden /> Reportar un problema
                      </Button>
                    }
                  />
                )}
                {canCancel && (
                  <CancelOrderDialog
                    pending={cancelOrder.isPending}
                    onConfirm={(done) => cancelOrder.mutate(order.id, { onSettled: done })}
                    trigger={
                      <Button
                        variant="ghost"
                        className="w-full text-semantic-down hover:text-semantic-down"
                        disabled={busy}
                      >
                        <XCircle aria-hidden /> Cancelar pedido
                      </Button>
                    }
                  />
                )}
              </div>
            )}
          </section>

          <DetailCard
            title="Estado"
            icon={ListChecks}
            aside={
              ACTIVE_ORDER_STATUSES.has(status) ? (
                <span className="caption text-body-text">Se actualiza cada 30 s</span>
              ) : undefined
            }
          >
            <StatusStepper
              status={status}
              fulfillmentStatus={order.fulfillmentStatus}
              orientation="vertical"
            />
          </DetailCard>

          {/* viajero asignado: datos públicos y reputación, SIN contacto */}
          {order.traveler && (
            <section className="space-y-4 rounded-[24px] border border-hairline bg-card p-5 sm:p-6">
              <div className="flex items-center gap-3">
                <IconTile icon={UserRound} />
                <div className="min-w-0">
                  <p className="caption text-body-text">Viajero asignado</p>
                  <p className="title-sm text-ink">
                    {order.traveler.firstName ?? "Sin nombre registrado"}
                  </p>
                  <p className="flex items-center gap-1.5 caption text-body-text">
                    <Star aria-hidden className="size-3.5 fill-accent-yellow text-accent-yellow" />
                    {order.traveler.reputationCount > 0 ? (
                      <>
                        <span className="number-display text-[13px] text-ink">
                          {order.traveler.reputationScore.toFixed(1)}
                        </span>
                        <span>· {order.traveler.reputationCount} entregas calificadas</span>
                      </>
                    ) : (
                      <span>Sin calificaciones</span>
                    )}
                  </p>
                </div>
              </div>
              <SupportButton context={`mi pedido ${order.productName}`} className="w-full" />
            </section>
          )}
        </div>

        {/* Datos del pedido e historial */}
        <div className="space-y-6 lg:col-start-1 lg:row-start-1">
          <DetailCard title="Datos del pedido" icon={ReceiptText}>
            <DetailList className="-my-3">
              <DetailItem label="Tienda">
                <a
                  href={order.productUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 font-medium break-all text-primary hover:underline"
                >
                  {host ?? "Ver en la tienda"}
                  <ExternalLink aria-hidden className="size-3.5 shrink-0" />
                  <span className="sr-only">(se abre en una pestaña nueva)</span>
                </a>
              </DetailItem>
              <DetailItem label="Tamaño">
                <span className="inline-flex items-center gap-2">
                  <SizeIcon size={order.sizeCategory} className="size-4 text-body-text" />
                  {sizeLabel(order.sizeCategory)}
                </span>
              </DetailItem>
              {corridor && (
                <DetailItem label="Ruta">
                  <span className="inline-flex flex-wrap items-center gap-x-2">
                    {corridor.origin.name}
                    <ArrowRight aria-label="hacia" className="size-3.5 text-body-text" />
                    {corridor.destination.name}
                  </span>
                </DetailItem>
              )}
              {city && <DetailItem label="Ciudad de entrega">{city.name}</DetailItem>}
              <DetailItem label="Fecha de creación">{formatLongDate(order.createdAt)}</DetailItem>
              <DetailItem label="Fecha límite">
                {order.neededBy ? formatDay(order.neededBy, LONG_DATE_PATTERN) : "Sin fecha límite"}
              </DetailItem>
            </DetailList>
          </DetailCard>

          <DetailCard title="Historial" icon={History}>
            <OrderTimeline entries={order.timeline} />
          </DetailCard>
        </div>
      </div>
    </div>
  );
}
