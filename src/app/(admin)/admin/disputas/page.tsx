"use client";

import { CircleCheck, ShieldAlert } from "lucide-react";
import { useMemo, useState } from "react";
import { ListCard, ListRow } from "@/components/data/list-card";
import { EmptyState } from "@/components/feedback/empty-state";
import { ErrorState } from "@/components/feedback/error-state";
import { IconTile } from "@/components/feedback/icon-tile";
import { ListSkeleton } from "@/components/feedback/list-skeleton";
import { SuccessIllustration } from "@/components/illustrations/spot";
import { PageContainer } from "@/components/layout/page-container";
import { PageHeader } from "@/components/layout/page-header";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Dispute, useDisputes, useResolveDispute } from "@/features/admin/api";
import { formatDateTime } from "@/features/admin/components/admin-format";
import { QueueSection, StatusPill, TableCard } from "@/features/admin/components/admin-ui";
import { LoadMore } from "@/features/admin/components/load-more";
import { shortId } from "@/features/admin/kyc-format";
import { flattenPages, loadedCountLabel } from "@/features/admin/pagination";

const DISPUTE_STATUS: Record<Dispute["status"], { label: string; toneClass: string }> = {
  OPEN: { label: "Abierta", toneClass: "text-semantic-down" },
  UNDER_REVIEW: { label: "En revisión", toneClass: "text-primary" },
  RESOLVED: { label: "Resuelta", toneClass: "text-semantic-up" },
  REJECTED: { label: "Rechazada", toneClass: "text-body-text" },
};

function ResolveDialog({ dispute }: { dispute: Dispute }) {
  const [open, setOpen] = useState(false);
  const resolve = useResolveDispute();

  const act = (
    resolution: "RESOLVED" | "REJECTED",
    orderOutcome: "CANCEL_ORDER" | "RESUME_ORDER",
  ) =>
    resolve.mutate(
      { disputeId: dispute.id, resolution, orderOutcome },
      { onSuccess: () => setOpen(false) },
    );

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button size="sm">Resolver</Button>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Resolver disputa</DialogTitle>
          <DialogDescription>
            Pedido <span className="number-display text-sm text-ink">{shortId(dispute.orderId)}</span>
          </DialogDescription>
        </DialogHeader>
        <blockquote className="body-sm rounded-[12px] border border-hairline bg-surface-soft px-4 py-3 text-ink">
          {dispute.reason}
        </blockquote>
        <div className="grid gap-2">
          <Button disabled={resolve.isPending} onClick={() => act("RESOLVED", "RESUME_ORDER")}>
            Resolver y reanudar el pedido
          </Button>
          <Button
            variant="destructive"
            disabled={resolve.isPending}
            onClick={() => act("RESOLVED", "CANCEL_ORDER")}
          >
            Resolver y cancelar el pedido
          </Button>
          <Button
            variant="outline"
            disabled={resolve.isPending}
            onClick={() => act("REJECTED", "RESUME_ORDER")}
          >
            Rechazar disputa y reanudar el pedido
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}

function DisputeTable({ disputes, withAction }: { disputes: Dispute[]; withAction: boolean }) {
  return (
    <>
      <TableCard className="hidden lg:block">
        <Table className="min-w-[720px]">
          <TableHeader>
            <TableRow>
              <TableHead>Motivo</TableHead>
              <TableHead>Pedido</TableHead>
              <TableHead>Fecha de apertura</TableHead>
              <TableHead>Estado</TableHead>
              {withAction && <TableHead className="text-right">Acciones</TableHead>}
            </TableRow>
          </TableHeader>
          <TableBody>
            {disputes.map((d) => {
              const status = DISPUTE_STATUS[d.status];
              return (
                <TableRow key={d.id}>
                  <TableCell className="max-w-[360px]">
                    <p className="line-clamp-2 text-ink">{d.reason}</p>
                  </TableCell>
                  <TableCell>
                    <span className="number-display text-sm">{shortId(d.orderId)}</span>
                  </TableCell>
                  <TableCell className="whitespace-nowrap text-body-text">{formatDateTime(d.createdAt)}</TableCell>
                  <TableCell>
                    <StatusPill label={status.label} toneClass={status.toneClass} />
                  </TableCell>
                  {withAction && (
                    <TableCell className="text-right">
                      <ResolveDialog dispute={d} />
                    </TableCell>
                  )}
                </TableRow>
              );
            })}
          </TableBody>
        </Table>
      </TableCard>
      <ListCard className="lg:hidden">
        {disputes.map((d) => {
          const status = DISPUTE_STATUS[d.status];
          return (
            <ListRow
              key={d.id}
              leading={<IconTile icon={ShieldAlert} tone={withAction ? "danger" : "neutral"} />}
              title={d.reason}
              meta={
                <>
                  Pedido <span className="number-display text-xs">{shortId(d.orderId)}</span> ·{" "}
                  {formatDateTime(d.createdAt)}
                </>
              }
              trailing={
                <>
                  <StatusPill label={status.label} toneClass={status.toneClass} />
                  {withAction && <ResolveDialog dispute={d} />}
                </>
              }
            />
          );
        })}
      </ListCard>
    </>
  );
}

export default function AdminDisputesPage() {
  const open = useDisputes("OPEN");
  const closed = useDisputes("RESOLVED");
  const openRows = useMemo(() => flattenPages(open.data?.pages), [open.data]);
  const closedRows = useMemo(() => flattenPages(closed.data?.pages), [closed.data]);

  return (
    <PageContainer>
      <PageHeader title="Disputas" />

      <QueueSection
        title="Abiertas"
        icon={ShieldAlert}
        count={open.data ? loadedCountLabel(openRows.length, open.hasNextPage) : undefined}
      >
        {open.isPending ? (
          <ListSkeleton rows={3} />
        ) : open.isError && !open.data ? (
          <ErrorState title="No se pudieron cargar las disputas" error={open.error} onRetry={() => void open.refetch()} />
        ) : openRows.length === 0 ? (
          <EmptyState illustration={<SuccessIllustration />} title="Sin disputas abiertas" />
        ) : (
          <>
            <DisputeTable disputes={openRows} withAction />
            <LoadMore query={open} loaded={openRows.length} noun={["disputa cargada", "disputas cargadas"]} />
          </>
        )}
      </QueueSection>

      <QueueSection
        title="Resueltas recientemente"
        icon={CircleCheck}
        count={closed.data ? loadedCountLabel(closedRows.length, closed.hasNextPage) : undefined}
      >
        {closed.isPending ? (
          <ListSkeleton rows={2} />
        ) : closed.isError && !closed.data ? (
          <ErrorState title="No se pudieron cargar las disputas resueltas" error={closed.error} onRetry={() => void closed.refetch()} />
        ) : closedRows.length === 0 ? (
          <EmptyState
            compact
            illustration={<SuccessIllustration />}
            title="Sin disputas resueltas"
            className="rounded-[24px] border border-dashed border-hairline"
          />
        ) : (
          <>
            <DisputeTable disputes={closedRows} withAction={false} />
            <LoadMore query={closed} loaded={closedRows.length} noun={["disputa cargada", "disputas cargadas"]} />
          </>
        )}
      </QueueSection>
    </PageContainer>
  );
}
