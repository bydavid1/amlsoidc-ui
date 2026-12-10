"use client";

import {
  ClipboardList,
  Gauge,
  History,
  Package,
  SlidersHorizontal,
  Star,
  ThumbsUp,
  TrendingUp,
  TriangleAlert,
} from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { ListRow } from "@/components/data/list-card";
import { StatCard } from "@/components/data/stat-card";
import { DetailItem, DetailList } from "@/components/data/detail-list";
import { EmptyState } from "@/components/feedback/empty-state";
import { ErrorState } from "@/components/feedback/error-state";
import { IconTile } from "@/components/feedback/icon-tile";
import { SearchIllustration } from "@/components/illustrations/spot";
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
import { Skeleton } from "@/components/ui/skeleton";
import { Textarea } from "@/components/ui/textarea";
import { useAdjustTravelerLimit, useTravelerRiskProfile } from "@/features/admin/api";
import { shortId } from "@/features/admin/kyc-format";
import { ApiError } from "@/lib/api/types";
import { formatDate, formatDateTime, formatMoney, personLabel } from "./admin-format";
import { PersonAvatar, SectionCard } from "./admin-ui";

const LIMIT_ACTION_LABELS: Record<string, string> = {
  CREATED: "Límite creado",
  UPDATED: "Límite actualizado",
  REMOVED: "Límite eliminado",
};

function AdjustLimitDialog({
  travelerProfileId,
  currentAmount,
  currentCurrency,
}: {
  travelerProfileId: string;
  currentAmount: number | null;
  currentCurrency: string;
}) {
  const [open, setOpen] = useState(false);
  const [amount, setAmount] = useState(currentAmount?.toString() ?? "");
  const [currency, setCurrency] = useState(currentCurrency);
  const [reason, setReason] = useState("");
  const adjust = useAdjustTravelerLimit();

  const parsedAmount = Number(amount);
  const trimmedReason = reason.trim();
  const disabled =
    adjust.isPending ||
    !Number.isFinite(parsedAmount) ||
    parsedAmount < 0 ||
    !/^[A-Za-z]{3}$/.test(currency) ||
    trimmedReason.length < 5 ||
    trimmedReason.length > 500;

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        setOpen(next);
        if (!next) setReason("");
      }}
    >
      <DialogTrigger asChild>
        <Button>
          <SlidersHorizontal aria-hidden /> Ajustar límite
        </Button>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Ajustar límite</DialogTitle>
          <DialogDescription>
            Reemplaza el valor máximo de pedido que este viajero puede reclamar.
          </DialogDescription>
        </DialogHeader>
        <div className="grid gap-5 sm:grid-cols-[minmax(0,1fr)_112px]">
          <div className="min-w-0 space-y-2">
            <Label htmlFor="limit-amount">Monto máximo</Label>
            <Input
              id="limit-amount"
              type="number"
              inputMode="decimal"
              min={0}
              step="0.01"
              value={amount}
              onChange={(event) => setAmount(event.target.value)}
              placeholder="500.00"
              className="font-mono"
            />
          </div>
          <div className="min-w-0 space-y-2">
            <Label htmlFor="limit-currency">Moneda</Label>
            <Input
              id="limit-currency"
              value={currency}
              onChange={(event) => setCurrency(event.target.value.toUpperCase().slice(0, 3))}
              maxLength={3}
              placeholder="USD"
              className="uppercase"
            />
          </div>
          <div className="min-w-0 space-y-2 sm:col-span-2">
            <Label htmlFor="limit-reason">Motivo</Label>
            <Textarea
              id="limit-reason"
              value={reason}
              onChange={(event) => setReason(event.target.value)}
              maxLength={500}
              aria-describedby="limit-reason-hint"
            />
            <p id="limit-reason-hint" className="caption text-body-text">
              Entre 5 y 500 caracteres.
            </p>
          </div>
        </div>
        <DialogFooter>
          <DialogClose asChild>
            <Button variant="outline">Cancelar</Button>
          </DialogClose>
          <Button
            disabled={disabled}
            onClick={() =>
              adjust.mutate(
                {
                  travelerProfileId,
                  maxOrderValueAmount: parsedAmount,
                  currency,
                  reason: trimmedReason,
                },
                { onSuccess: () => setOpen(false) },
              )
            }
          >
            {adjust.isPending ? "Guardando…" : "Confirmar ajuste"}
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
          <Skeleton className="h-5 w-32" />
          <Skeleton className="h-9 w-2/3 max-w-sm" />
          <Skeleton className="h-5 w-56" />
        </div>
        <div className="grid grid-cols-2 gap-4 lg:grid-cols-5">
          {[1, 2, 3, 4, 5].map((i) => (
            <Skeleton key={i} className="h-[124px] w-full rounded-[24px]" />
          ))}
        </div>
        <Skeleton className="h-40 w-full rounded-[24px]" />
      </div>
    </PageContainer>
  );
}

export function TravelerRiskProfile({ travelerProfileId }: { travelerProfileId: string }) {
  const query = useTravelerRiskProfile(travelerProfileId);
  const profile = query.data;

  if (query.isLoading) {
    return <DetailSkeleton />;
  }

  if (query.isError || !profile) {
    const notFound = query.error instanceof ApiError && query.error.status === 404;
    const back = { href: "/admin/usuarios", label: "Usuarios" };
    return (
      <PageContainer size="medium">
        <PageHeader back={back} title="Perfil de riesgo" />
        {notFound || !query.isError ? (
          <EmptyState
            illustration={<SearchIllustration />}
            title="Perfil de viajero no encontrado"
            description="El perfil no existe o fue eliminado."
            action={
              <Button asChild variant="outline">
                <Link href={back.href}>Ver usuarios</Link>
              </Button>
            }
          />
        ) : (
          <ErrorState title="No se pudo cargar el perfil de riesgo" error={query.error} onRetry={() => void query.refetch()} />
        )}
      </PageContainer>
    );
  }

  const name = personLabel(profile.user.firstName, profile.user.email);

  return (
    <PageContainer size="medium">
      <PageHeader
        back={{ href: `/admin/usuarios/${profile.user.id}`, label: "Ficha del usuario" }}
        title={
          <span className="flex items-center gap-3">
            <PersonAvatar name={name} className="size-11 text-base" />
            <span className="min-w-0 break-words">{name}</span>
          </span>
        }
        description={
          <span className="flex flex-wrap gap-x-2">
            <span>Perfil de riesgo ·</span>
            <span className="break-all">{profile.user.email}</span>
            {profile.user.phone && <span className="whitespace-nowrap">· {profile.user.phone}</span>}
          </span>
        }
        actions={
          <AdjustLimitDialog
            travelerProfileId={profile.travelerProfileId}
            currentAmount={profile.limitOverride?.maxOrderValueAmount ?? null}
            currentCurrency={profile.limitOverride?.currency ?? "USD"}
          />
        }
      />

      <div className="grid grid-cols-2 gap-4 lg:grid-cols-5">
        <StatCard label="Reputación" value={profile.reputationScore.toFixed(2)} icon={Star} />
        <StatCard label="Calificaciones" value={profile.reputationCount} icon={ThumbsUp} tone="neutral" />
        <StatCard label="Asignaciones" value={profile.assignmentsTotal} icon={ClipboardList} tone="neutral" />
        <StatCard
          label="Tasa de éxito"
          value={profile.successRate === null ? "—" : `${profile.successRate}%`}
          icon={TrendingUp}
          tone="neutral"
        />
        <StatCard
          label="Incidentes"
          value={profile.incidentsTotal}
          icon={TriangleAlert}
          tone={profile.incidentsTotal > 0 ? "warning" : "neutral"}
          className="col-span-2 lg:col-span-1"
        />
      </div>

      <SectionCard title="Límite vigente" icon={Gauge}>
        {profile.limitOverride ? (
          <div className="space-y-4">
            <p className="flex items-baseline gap-2">
              <span className="number-display text-3xl text-ink">
                {formatMoney(profile.limitOverride.maxOrderValueAmount, profile.limitOverride.currency)}
              </span>
              <span className="body-sm text-body-text">{profile.limitOverride.currency}</span>
            </p>
            <DetailList>
              <DetailItem label="Motivo">{profile.limitOverride.reason}</DetailItem>
              <DetailItem label="Ajustado por">
                <span className="number-display text-sm">{shortId(profile.limitOverride.changedByUserId)}</span>
              </DetailItem>
              <DetailItem label="Última actualización">
                {formatDateTime(profile.limitOverride.updatedAt)}
              </DetailItem>
            </DetailList>
          </div>
        ) : (
          <p className="body-sm text-body-text">Sin límite manual. Aplica el límite por defecto del sistema.</p>
        )}
      </SectionCard>

      <div className="grid gap-6 lg:grid-cols-2">
        <SectionCard title="Asignaciones" icon={Package}>
          {profile.trips.length === 0 ? (
            <p className="body-sm text-body-text">Sin asignaciones.</p>
          ) : (
            <ul className="divide-y divide-hairline-soft">
              {profile.trips.map((trip) => (
                <ListRow
                  key={trip.assignmentId}
                  href={`/admin/operacion/${trip.orderId}`}
                  title={trip.productName}
                  meta={`Reclamado el ${formatDate(trip.claimedAt)}`}
                  trailing={<OrderStatusBadge status={trip.orderStatus} />}
                  className="-mx-2 rounded-[12px] px-2 py-3 sm:px-2"
                />
              ))}
            </ul>
          )}
        </SectionCard>

        <SectionCard title="Historial de cambios de límite" icon={History}>
          {profile.limitAuditLogs.length === 0 ? (
            <p className="body-sm text-body-text">Sin cambios registrados.</p>
          ) : (
            <ul className="divide-y divide-hairline-soft">
              {profile.limitAuditLogs.map((log) => (
                <li key={log.id} className="flex gap-3 py-3 first:pt-0 last:pb-0">
                  <IconTile icon={SlidersHorizontal} size="sm" tone="neutral" />
                  <div className="min-w-0 space-y-0.5">
                    <p className="title-sm text-ink">{LIMIT_ACTION_LABELS[log.action] ?? log.action}</p>
                    <p className="number-display text-sm text-ink">
                      {log.fromAmount !== null && <>{formatMoney(log.fromAmount, log.currency)} → </>}
                      {log.toAmount !== null ? formatMoney(log.toAmount, log.currency) : "—"}
                    </p>
                    <p className="body-sm break-words text-body-text">{log.reason}</p>
                    <p className="caption text-muted-foreground">
                      Por <span className="number-display text-xs">{shortId(log.changedByUserId)}</span> ·{" "}
                      {formatDateTime(log.createdAt)}
                    </p>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </SectionCard>
      </div>
    </PageContainer>
  );
}
