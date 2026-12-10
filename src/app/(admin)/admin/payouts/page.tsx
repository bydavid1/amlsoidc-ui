"use client";

import { History, RotateCcw, Wallet } from "lucide-react";
import { useMemo, useState } from "react";
import { ListCard, ListRow } from "@/components/data/list-card";
import { ConfirmDialog } from "@/components/feedback/confirm-dialog";
import { EmptyState } from "@/components/feedback/empty-state";
import { ErrorState } from "@/components/feedback/error-state";
import { IconTile } from "@/components/feedback/icon-tile";
import { ListSkeleton } from "@/components/feedback/list-skeleton";
import { PaymentIllustration, SuccessIllustration } from "@/components/illustrations/spot";
import { PageContainer } from "@/components/layout/page-container";
import { PageHeader } from "@/components/layout/page-header";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import {
  adminExports,
  Payout,
  Refund,
  useAdminOrder,
  useMarkPayoutPaid,
  useMarkRefunded,
  usePayouts,
  useRefunds,
} from "@/features/admin/api";
import { formatDate, formatMoney } from "@/features/admin/components/admin-format";
import { QueueSection, StatusPill, TableCard } from "@/features/admin/components/admin-ui";
import { ExportCsvButton } from "@/features/admin/components/export-csv-button";
import { LoadMore } from "@/features/admin/components/load-more";
import { PAYOUT_COLUMNS, REFUND_COLUMNS } from "@/features/admin/exports";
import { shortId } from "@/features/admin/kyc-format";
import { flattenPages, loadedCountLabel } from "@/features/admin/pagination";

const EMPTY_BORDER = "rounded-[24px] border border-dashed border-hairline";

function travelerName(p: Payout): string {
  return p.travelerFirstName ?? "Viajero sin nombre";
}

/** «Marcar como pagado»: el pago al viajero se registra como ejecutado. Sin deshacer en la API. */
function MarkPaidDialog({ payout }: { payout: Payout }) {
  const markPaid = useMarkPayoutPaid();

  return (
    <ConfirmDialog
      trigger={<Button size="sm">Marcar como pagado</Button>}
      title="Marcar como pagado"
      description="Registra que el pago al viajero ya se ejecutó. No se puede deshacer."
      details={[
        { label: "Viajero", value: travelerName(payout) },
        {
          label: "Teléfono",
          value: payout.travelerPhone ? <span className="number-display text-sm">{payout.travelerPhone}</span> : "—",
        },
        { label: "Pedido", value: payout.productName },
        {
          label: "Importe",
          value: <span className="number-display text-base font-semibold">{formatMoney(payout.rewardAmount)}</span>,
        },
      ]}
      confirmLabel="Marcar como pagado"
      pendingLabel="Marcando…"
      pending={markPaid.isPending}
      onConfirm={(close) => markPaid.mutate(payout.paymentId, { onSuccess: close })}
    />
  );
}

function DuePayouts({ payouts }: { payouts: Payout[] }) {
  const action = (p: Payout) => <MarkPaidDialog payout={p} />;

  return (
    <>
      <TableCard className="hidden lg:block">
        <Table className="min-w-[720px]">
          <TableHeader>
            <TableRow>
              <TableHead>Viajero</TableHead>
              <TableHead>Pedido</TableHead>
              <TableHead className="text-right">Importe</TableHead>
              <TableHead className="text-right">Acciones</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {payouts.map((p) => (
              <TableRow key={p.paymentId}>
                <TableCell>
                  <p className="font-medium text-ink">{travelerName(p)}</p>
                  {p.travelerPhone && <p className="number-display text-xs text-body-text">{p.travelerPhone}</p>}
                </TableCell>
                <TableCell className="max-w-[280px] truncate text-body-text">{p.productName}</TableCell>
                <TableCell className="text-right">
                  <span className="number-display text-sm font-semibold">{formatMoney(p.rewardAmount)}</span>
                </TableCell>
                <TableCell className="text-right">{action(p)}</TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </TableCard>
      <ListCard className="lg:hidden">
        {payouts.map((p) => (
          <ListRow
            key={p.paymentId}
            leading={<IconTile icon={Wallet} />}
            title={travelerName(p)}
            meta={
              <>
                <span className="block truncate">{p.productName}</span>
                {p.travelerPhone && <span className="number-display block text-xs">{p.travelerPhone}</span>}
              </>
            }
            trailing={
              <>
                <span className="number-display text-base font-semibold text-ink">{formatMoney(p.rewardAmount)}</span>
                {action(p)}
              </>
            }
          />
        ))}
      </ListCard>
    </>
  );
}

/**
 * «Marcar como reembolsado». `GET /admin/refunds` no trae comprador ni producto:
 * se leen del pedido (`GET /admin/orders/:id`) al abrir el diálogo.
 */
function MarkRefundedDialog({ refund }: { refund: Refund }) {
  const [open, setOpen] = useState(false);
  const markRefunded = useMarkRefunded();
  const order = useAdminOrder(refund.orderId, { enabled: open });

  const fromOrder = (value: (o: NonNullable<typeof order.data>) => React.ReactNode) =>
    order.data ? value(order.data) : order.isError ? "No disponible" : <Skeleton className="ml-auto h-4 w-40" />;

  return (
    <ConfirmDialog
      open={open}
      onOpenChange={setOpen}
      trigger={
        <Button size="sm" variant="secondary">
          Marcar como reembolsado
        </Button>
      }
      title="Marcar como reembolsado"
      description="Registra que el reembolso al comprador ya se ejecutó. No se puede deshacer."
      details={[
        { label: "Comprador", value: fromOrder((o) => <span className="break-all">{o.buyerEmail}</span>) },
        { label: "Pedido", value: fromOrder((o) => o.productName) },
        {
          label: "Importe",
          value: (
            <span className="number-display text-base font-semibold">{formatMoney(refund.amount, refund.currency)}</span>
          ),
        },
      ]}
      confirmLabel="Marcar como reembolsado"
      pendingLabel="Marcando…"
      pending={markRefunded.isPending}
      onConfirm={(close) => markRefunded.mutate(refund.paymentId, { onSuccess: close })}
    />
  );
}

function PendingRefunds({ refunds }: { refunds: Refund[] }) {
  const action = (r: Refund) => <MarkRefundedDialog refund={r} />;

  return (
    <>
      <TableCard className="hidden lg:block">
        <Table className="min-w-[640px]">
          <TableHeader>
            <TableRow>
              <TableHead>Pedido</TableHead>
              <TableHead>Moneda</TableHead>
              <TableHead className="text-right">Importe</TableHead>
              <TableHead className="text-right">Acciones</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {refunds.map((r) => (
              <TableRow key={r.paymentId}>
                <TableCell>
                  <span className="number-display text-sm">{shortId(r.orderId)}</span>
                </TableCell>
                <TableCell className="text-body-text">{r.currency}</TableCell>
                <TableCell className="text-right">
                  <span className="number-display text-sm font-semibold">{formatMoney(r.amount, r.currency)}</span>
                </TableCell>
                <TableCell className="text-right">{action(r)}</TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </TableCard>
      <ListCard className="lg:hidden">
        {refunds.map((r) => (
          <ListRow
            key={r.paymentId}
            leading={<IconTile icon={RotateCcw} tone="neutral" />}
            title={
              <>
                Pedido <span className="number-display text-sm">{shortId(r.orderId)}</span>
              </>
            }
            meta={r.currency}
            trailing={
              <>
                <span className="number-display text-base font-semibold text-ink">
                  {formatMoney(r.amount, r.currency)}
                </span>
                {action(r)}
              </>
            }
          />
        ))}
      </ListCard>
    </>
  );
}

function PaidPayouts({ payouts }: { payouts: Payout[] }) {
  return (
    <>
      <TableCard className="hidden lg:block">
        <Table className="min-w-[720px]">
          <TableHeader>
            <TableRow>
              <TableHead>Viajero</TableHead>
              <TableHead>Pedido</TableHead>
              <TableHead>Fecha de pago</TableHead>
              <TableHead>Estado</TableHead>
              <TableHead className="text-right">Importe</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {payouts.map((p) => (
              <TableRow key={p.paymentId}>
                <TableCell className="font-medium">{travelerName(p)}</TableCell>
                <TableCell className="max-w-[280px] truncate text-body-text">{p.productName}</TableCell>
                <TableCell className="whitespace-nowrap text-body-text">
                  {p.payoutAt ? formatDate(p.payoutAt) : "—"}
                </TableCell>
                <TableCell>
                  <StatusPill label="Pagado" toneClass="text-semantic-up" />
                </TableCell>
                <TableCell className="text-right">
                  <span className="number-display text-sm">{formatMoney(p.rewardAmount)}</span>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </TableCard>
      <ListCard className="lg:hidden">
        {payouts.map((p) => (
          <ListRow
            key={p.paymentId}
            leading={<IconTile icon={Wallet} tone="neutral" />}
            title={travelerName(p)}
            meta={`${p.productName}${p.payoutAt ? ` · ${formatDate(p.payoutAt)}` : ""}`}
            trailing={
              <>
                <StatusPill label="Pagado" toneClass="text-semantic-up" />
                <span className="number-display text-base text-ink">{formatMoney(p.rewardAmount)}</span>
              </>
            }
          />
        ))}
      </ListCard>
    </>
  );
}

export default function AdminPayoutsPage() {
  const due = usePayouts("DUE");
  const paid = usePayouts("PAID_OUT");
  const refunds = useRefunds();

  const dueRows = useMemo(() => flattenPages(due.data?.pages), [due.data]);
  const paidRows = useMemo(() => flattenPages(paid.data?.pages), [paid.data]);
  const refundRows = useMemo(() => flattenPages(refunds.data?.pages), [refunds.data]);

  return (
    <PageContainer>
      <PageHeader title="Pagos y reembolsos" description="Pagos pendientes a viajeros y reembolsos a compradores." />

      <QueueSection
        title="Pagos pendientes a viajeros"
        icon={Wallet}
        count={due.data ? loadedCountLabel(dueRows.length, due.hasNextPage) : undefined}
        actions={
          dueRows.length > 0 && (
            <ExportCsvButton
              load={() => adminExports.payouts("DUE")}
              columns={PAYOUT_COLUMNS}
              fileBase="pagos-al-viajero"
            />
          )
        }
      >
        {due.isPending ? (
          <ListSkeleton rows={3} />
        ) : due.isError && !due.data ? (
          <ErrorState title="No se pudieron cargar los pagos pendientes" error={due.error} onRetry={() => void due.refetch()} />
        ) : dueRows.length === 0 ? (
          <EmptyState illustration={<SuccessIllustration />} title="Sin pagos pendientes" />
        ) : (
          <>
            <DuePayouts payouts={dueRows} />
            <LoadMore query={due} loaded={dueRows.length} noun={["pago cargado", "pagos cargados"]} />
          </>
        )}
      </QueueSection>

      <QueueSection
        title="Reembolsos pendientes"
        icon={RotateCcw}
        count={refunds.data ? loadedCountLabel(refundRows.length, refunds.hasNextPage) : undefined}
        actions={
          refundRows.length > 0 && (
            <ExportCsvButton
              load={() => adminExports.refunds()}
              columns={REFUND_COLUMNS}
              fileBase="reembolsos-pendientes"
            />
          )
        }
      >
        {refunds.isPending ? (
          <ListSkeleton rows={2} />
        ) : refunds.isError && !refunds.data ? (
          <ErrorState title="No se pudieron cargar los reembolsos" error={refunds.error} onRetry={() => void refunds.refetch()} />
        ) : refundRows.length === 0 ? (
          <EmptyState
            compact
            illustration={<PaymentIllustration />}
            title="Sin reembolsos pendientes"
            className={EMPTY_BORDER}
          />
        ) : (
          <>
            <PendingRefunds refunds={refundRows} />
            <LoadMore query={refunds} loaded={refundRows.length} noun={["reembolso cargado", "reembolsos cargados"]} />
          </>
        )}
      </QueueSection>

      <QueueSection
        title="Historial de pagos"
        icon={History}
        count={paid.data ? loadedCountLabel(paidRows.length, paid.hasNextPage) : undefined}
        actions={
          paidRows.length > 0 && (
            <ExportCsvButton
              load={() => adminExports.payouts("PAID_OUT")}
              columns={PAYOUT_COLUMNS}
              fileBase="pagos-al-viajero-historial"
            />
          )
        }
      >
        {paid.isPending ? (
          <ListSkeleton rows={2} />
        ) : paid.isError && !paid.data ? (
          <ErrorState title="No se pudo cargar el historial" error={paid.error} onRetry={() => void paid.refetch()} />
        ) : paidRows.length === 0 ? (
          <EmptyState
            compact
            illustration={<PaymentIllustration />}
            title="Sin pagos registrados"
            className={EMPTY_BORDER}
          />
        ) : (
          <>
            <PaidPayouts payouts={paidRows} />
            <LoadMore query={paid} loaded={paidRows.length} noun={["pago cargado", "pagos cargados"]} />
          </>
        )}
      </QueueSection>
    </PageContainer>
  );
}
