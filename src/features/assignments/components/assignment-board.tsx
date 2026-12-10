"use client";

import {
  CircleCheck,
  Clock,
  Handshake,
  MapPin,
  MapPinPlus,
  PackageCheck,
  Plane,
  ShoppingCart,
  Warehouse,
  type LucideIcon,
} from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { ListCard, ListRow } from "@/components/data/list-card";
import { EmptyState } from "@/components/feedback/empty-state";
import { ErrorState } from "@/components/feedback/error-state";
import { IconTile } from "@/components/feedback/icon-tile";
import { ListSkeleton } from "@/components/feedback/list-skeleton";
import { PackageIllustration } from "@/components/illustrations/spot";
import { OrderStatusBadge } from "@/components/status/order-status-badge";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Textarea } from "@/components/ui/textarea";
import { cn } from "@/lib/utils";
import { Assignment, TravelerNextAction, travelerNextAction } from "../api";
import {
  groupAssignmentsByWorkState,
  loadedCountLabel,
  summarizeTravelerEarnings,
} from "../earnings";
import {
  useConfirmDirectDelivery,
  useConfirmPurchase,
  useMarkInTransit,
  useMarkReceived,
  useMyAssignments,
  useSetReceivingAddress,
} from "../hooks";
import { formatShortDate } from "@/features/orders/components/order-format";
import { EarningsSummary } from "./earnings-summary";
import { sizeIcon, sizeLabel } from "./size-icon";
import { TravelerStepper } from "./traveler-stepper";
import { travelerProgress } from "./traveler-steps";

type NextStepCopy = {
  mode: "action" | "wait" | "done";
  icon: LucideIcon;
  title: string;
  description?: string;
};

/** Siguiente paso del viajero por `travelerNextAction` (la acción la decide el estado real del pedido). */
const NEXT_STEP: Partial<Record<TravelerNextAction["kind"], NextStepCopy>> = {
  "set-address": {
    mode: "action",
    icon: MapPinPlus,
    title: "Registrar dirección de recepción",
    description: "Dirección en el país de origen donde recibirás el producto.",
  },
  "confirm-purchase": {
    mode: "action",
    icon: ShoppingCart,
    title: "Comprar el producto",
    description: "Compra el producto y registra la compra.",
  },
  "mark-received": {
    mode: "action",
    icon: PackageCheck,
    title: "Confirmar recepción",
    description: "Marca el producto como recibido cuando lo tengas.",
  },
  "mark-in-transit": {
    mode: "action",
    icon: Plane,
    title: "Iniciar traslado",
    description: "Marca el encargo en tránsito al salir de viaje.",
  },
  "confirm-direct-delivery": {
    mode: "action",
    icon: Handshake,
    title: "Entregar al comprador",
    description: "Confirma la entrega cuando el comprador reciba el producto.",
  },
  "deliver-to-hub": {
    mode: "action",
    icon: Warehouse,
    title: "Entregar en el punto de recepción",
    description: "Operaciones confirma la recepción y libera el pago.",
  },
  "wait-payment": {
    mode: "wait",
    icon: Clock,
    title: "Pago del comprador pendiente",
    description: "La compra se habilita al confirmarse el pago.",
  },
  "wait-purchase": {
    mode: "wait",
    icon: Clock,
    title: "Compra pendiente",
    description: "Operaciones realiza la compra del producto.",
  },
  "wait-tracking": {
    mode: "wait",
    icon: Clock,
    title: "Número de guía pendiente",
    description: "Compra registrada por Operaciones.",
  },
  "wait-buyer-confirmation": {
    mode: "wait",
    icon: Clock,
    title: "Entrega final pendiente",
    description: "Paquete recibido en el punto de recepción.",
  },
  done: { mode: "done", icon: CircleCheck, title: "Encargo entregado" },
};

const ASSIGNMENT_STATUS_LABEL: Record<Assignment["status"], string> = {
  OFFERED: "Ofrecido",
  ACCEPTED: "Aceptado",
  REJECTED: "Rechazado",
  EXPIRED: "Expirado",
  CANCELLED: "Cancelado",
};

/** Modelo hub: el viajero registra dónde recibirá el producto en origen. */
function SetAddressDialog({ assignment }: { assignment: Assignment }) {
  const [open, setOpen] = useState(false);
  const [address, setAddress] = useState("");
  const setReceivingAddress = useSetReceivingAddress();
  const fieldId = `address-${assignment.id}`;

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button>
          <MapPinPlus aria-hidden /> Registrar dirección
        </Button>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Dirección de recepción</DialogTitle>
          <DialogDescription>
            Dirección en el país de origen donde recibirás el producto. Solo la ve Operaciones; el
            comprador no tiene acceso.
          </DialogDescription>
        </DialogHeader>
        <div className="grid gap-2">
          <Label htmlFor={fieldId}>Dirección</Label>
          <Textarea
            id={fieldId}
            placeholder="2345 NW 107th Ave, Doral, FL 33172"
            value={address}
            onChange={(e) => setAddress(e.target.value)}
            aria-describedby={`${fieldId}-hint`}
          />
          <p id={`${fieldId}-hint`} className="caption text-muted-foreground">
            Calle y número, ciudad, estado y código postal.
          </p>
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={() => setOpen(false)}>
            Cancelar
          </Button>
          <Button
            disabled={setReceivingAddress.isPending || address.trim().length < 10}
            onClick={() =>
              setReceivingAddress.mutate(
                { id: assignment.id, addressLine: address.trim() },
                { onSuccess: () => setOpen(false) },
              )
            }
          >
            {setReceivingAddress.isPending ? "Guardando…" : "Guardar dirección"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

function NextStepPanel({
  copy,
  action,
  extra,
}: {
  copy: NextStepCopy;
  action?: React.ReactNode;
  extra?: React.ReactNode;
}) {
  return (
    <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
      <div className="flex min-w-0 items-start gap-3">
        <IconTile
          icon={copy.icon}
          size="sm"
          tone={copy.mode === "action" ? "primary" : copy.mode === "done" ? "success" : "neutral"}
        />
        <div className="min-w-0 space-y-0.5">
          {copy.mode !== "done" && (
            <p
              className={cn(
                "caption-strong",
                copy.mode === "action" ? "text-primary" : "text-body-text",
              )}
            >
              {copy.mode === "action" ? "Acción requerida" : "En espera"}
            </p>
          )}
          <p className="title-sm text-ink">{copy.title}</p>
          {copy.description && <p className="body-sm text-body-text">{copy.description}</p>}
          {extra}
        </div>
      </div>
      {action && <div className="shrink-0 max-sm:[&>*]:w-full">{action}</div>}
    </div>
  );
}

export function EngagementCard({ assignment }: { assignment: Assignment }) {
  const markReceived = useMarkReceived();
  const markInTransit = useMarkInTransit();
  const confirmPurchase = useConfirmPurchase();
  const confirmDirectDelivery = useConfirmDirectDelivery();
  const busy =
    markReceived.isPending ||
    markInTransit.isPending ||
    confirmPurchase.isPending ||
    confirmDirectDelivery.isPending;

  const next = travelerNextAction(assignment);
  const copy = NEXT_STEP[next.kind];
  const progress = travelerProgress(assignment);
  const size = sizeLabel(assignment.sizeCategory);
  const hubAddress = process.env.NEXT_PUBLIC_HUB_ADDRESS;

  let action: React.ReactNode = null;
  if (next.kind === "confirm-purchase") {
    action = (
      <Button disabled={busy} onClick={() => confirmPurchase.mutate(assignment.id)}>
        <ShoppingCart aria-hidden /> Confirmar compra
      </Button>
    );
  } else if (next.kind === "confirm-direct-delivery") {
    action = (
      <Button disabled={busy} onClick={() => confirmDirectDelivery.mutate(assignment.id)}>
        <Handshake aria-hidden /> Confirmar entrega
      </Button>
    );
  } else if (next.kind === "mark-received") {
    action = (
      <Button disabled={busy} onClick={() => markReceived.mutate(assignment.id)}>
        <PackageCheck aria-hidden /> Marcar como recibido
      </Button>
    );
  } else if (next.kind === "mark-in-transit") {
    action = (
      <Button disabled={busy} onClick={() => markInTransit.mutate(assignment.id)}>
        <Plane aria-hidden /> Marcar en tránsito
      </Button>
    );
  } else if (next.kind === "set-address") {
    action = <SetAddressDialog assignment={assignment} />;
  }

  return (
    <article className="overflow-hidden rounded-[24px] border border-hairline bg-card">
      <div className="flex items-start gap-4 p-4 sm:p-5">
        <IconTile icon={sizeIcon(assignment.sizeCategory)} />
        <div className="min-w-0 flex-1 space-y-2">
          <div className="flex flex-col gap-1 sm:flex-row sm:items-start sm:justify-between sm:gap-4">
            <h3 className="title-sm text-ink">{assignment.productName}</h3>
            <div className="flex shrink-0 flex-col gap-0.5 sm:items-end">
              <p className="flex items-baseline gap-2">
                <span className="caption text-body-text">Tu pago</span>
                <span className="number-display text-ink">
                  ${assignment.travelerRewardAmount.toFixed(2)}
                </span>
              </p>
              {assignment.payoutStatus === "PAID_OUT" && (
                <span className="caption font-medium text-semantic-up">
                  {assignment.payoutAt ? `Pagado el ${formatShortDate(assignment.payoutAt)}` : "Pagado"}
                </span>
              )}
              {assignment.payoutStatus === "DUE" && (
                <span className="caption text-body-text">Pendiente de pago</span>
              )}
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5 caption text-body-text">
            <OrderStatusBadge
              status={
                assignment.orderStatus === "SOURCING" && assignment.fulfillmentStatus
                  ? assignment.fulfillmentStatus
                  : assignment.orderStatus
              }
            />
            {size && <span>Tamaño {size.toLowerCase()}</span>}
            {assignment.servicePaid && (
              <span className="inline-flex items-center gap-1 font-medium text-semantic-up">
                <CircleCheck aria-hidden className="size-3.5" /> Pago del comprador confirmado
              </span>
            )}
          </div>
          {assignment.receivingAddressLine && (
            <p className="flex items-start gap-1.5 caption text-body-text">
              <MapPin aria-hidden className="mt-0.5 size-3.5 shrink-0" />
              <span className="min-w-0 break-words">
                Dirección de recepción: {assignment.receivingAddressLine}
              </span>
            </p>
          )}
        </div>
      </div>

      {progress && (
        <div className="border-t border-hairline-soft px-4 py-4 sm:px-5">
          <TravelerStepper progress={progress} />
        </div>
      )}

      {copy && (
        <div className="border-t border-hairline-soft bg-surface-soft px-4 py-4 sm:px-5">
          <NextStepPanel
            copy={copy}
            action={action}
            extra={
              next.kind === "deliver-to-hub" && hubAddress ? (
                <p className="flex items-start gap-1.5 pt-1 body-sm font-medium text-ink">
                  <MapPin aria-hidden className="mt-0.5 size-4 shrink-0 text-primary" />
                  <span className="min-w-0 break-words">{hubAddress}</span>
                </p>
              ) : undefined
            }
          />
        </div>
      )}
    </article>
  );
}

function TabCount({ label }: { label: string }) {
  return <span className="number-display text-xs text-body-text">{label}</span>;
}

function HistoryStatus({ assignment }: { assignment: Assignment }) {
  // asignación aún aceptada sobre un pedido cancelado o expirado: manda el estado del pedido
  if (assignment.status === "ACCEPTED") {
    return <OrderStatusBadge status={assignment.orderStatus} />;
  }
  return (
    <span
      className={cn(
        "inline-flex h-7 items-center rounded-full bg-surface-strong px-3 text-xs font-medium",
        assignment.status === "CANCELLED" ? "text-semantic-down" : "text-body-text",
      )}
    >
      {ASSIGNMENT_STATUS_LABEL[assignment.status]}
    </span>
  );
}

function EngagementList({ assignments }: { assignments: Assignment[] }) {
  return (
    <div className="space-y-4">
      {assignments.map((a) => (
        <EngagementCard key={a.id} assignment={a} />
      ))}
    </div>
  );
}

export function AssignmentBoard() {
  const query = useMyAssignments();

  if (query.isLoading) {
    return <ListSkeleton rows={2} />;
  }

  if (query.isError) {
    return (
      <ErrorState
        title="No se pudieron cargar los encargos"
        error={query.error}
        onRetry={() => void query.refetch()}
      />
    );
  }

  const assignments = query.data ?? [];
  const hasMore = query.hasNextPage;

  if (assignments.length === 0) {
    return (
      <EmptyState
        illustration={<PackageIllustration />}
        title="Sin encargos en curso"
        description="Reclama encargos desde un viaje publicado."
        action={
          <Button asChild>
            <Link href="/viajar">
              <Plane aria-hidden /> Ver mis viajes
            </Link>
          </Button>
        }
      />
    );
  }

  const groups = groupAssignmentsByWorkState(assignments);
  const earnings = summarizeTravelerEarnings(assignments);

  return (
    <div className="space-y-8">
      <EarningsSummary earnings={earnings} hasMore={hasMore} />

      <Tabs defaultValue="active">
        <TabsList aria-label="Encargos por estado">
          <TabsTrigger value="active">
            En curso <TabCount label={loadedCountLabel(groups.active.length, hasMore)} />
          </TabsTrigger>
          <TabsTrigger value="completed">
            Completados <TabCount label={loadedCountLabel(groups.completed.length, hasMore)} />
          </TabsTrigger>
          <TabsTrigger value="closed">
            Cancelados <TabCount label={loadedCountLabel(groups.closed.length, hasMore)} />
          </TabsTrigger>
        </TabsList>

        <TabsContent value="active">
          {groups.active.length === 0 ? (
            <EmptyState
              compact
              className="rounded-[24px] border border-dashed border-hairline"
              illustration={<PackageIllustration />}
              title="Sin encargos en curso"
              description="Reclama encargos desde un viaje publicado."
            />
          ) : (
            <EngagementList assignments={groups.active} />
          )}
        </TabsContent>

        <TabsContent value="completed">
          {groups.completed.length === 0 ? (
            <EmptyState
              compact
              className="rounded-[24px] border border-dashed border-hairline"
              illustration={<PackageIllustration />}
              title="Sin encargos completados"
            />
          ) : (
            <EngagementList assignments={groups.completed} />
          )}
        </TabsContent>

        <TabsContent value="closed">
          {groups.closed.length === 0 ? (
            <EmptyState
              compact
              className="rounded-[24px] border border-dashed border-hairline"
              illustration={<PackageIllustration />}
              title="Sin encargos cancelados"
            />
          ) : (
            <ListCard>
              {groups.closed.map((a) => (
                <ListRow
                  key={a.id}
                  leading={<IconTile icon={sizeIcon(a.sizeCategory)} tone="neutral" />}
                  title={a.productName}
                  meta={sizeLabel(a.sizeCategory)}
                  trailing={<HistoryStatus assignment={a} />}
                />
              ))}
            </ListCard>
          )}
        </TabsContent>
      </Tabs>

      {hasMore && (
        <div className="flex justify-center">
          <Button
            variant="outline"
            disabled={query.isFetchingNextPage}
            onClick={() => void query.fetchNextPage()}
          >
            {query.isFetchingNextPage ? "Cargando…" : "Cargar más"}
          </Button>
        </div>
      )}
    </div>
  );
}
