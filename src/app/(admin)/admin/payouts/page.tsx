"use client";

import { History, RotateCcw, Wallet } from "lucide-react";
import { ListCard, ListRow } from "@/components/data/list-card";
import { EmptyState } from "@/components/feedback/empty-state";
import { ErrorState } from "@/components/feedback/error-state";
import { IconTile } from "@/components/feedback/icon-tile";
import { ListSkeleton } from "@/components/feedback/list-skeleton";
import { PaymentIllustration, SuccessIllustration } from "@/components/illustrations/spot";
import { PageContainer } from "@/components/layout/page-container";
import { PageHeader } from "@/components/layout/page-header";
import { Button } from "@/components/ui/button";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import {
  Payout,
  Refund,
  useMarkPayoutPaid,
  useMarkRefunded,
  usePayouts,
  useRefunds,
} from "@/features/admin/api";
import { formatDate, formatMoney } from "@/features/admin/components/admin-format";
import { QueueSection, StatusPill, TableCard } from "@/features/admin/components/admin-ui";
import { shortId } from "@/features/admin/kyc-format";

const EMPTY_BORDER = "rounded-[24px] border border-dashed border-hairline";

function travelerName(p: Payout): string {
  return p.travelerFirstName ?? "Viajero sin nombre";
}

function DuePayouts({ payouts }: { payouts: Payout[] }) {
  const markPaid = useMarkPayoutPaid();

  const action = (p: Payout) => (
    <Button size="sm" disabled={markPaid.isPending} onClick={() => markPaid.mutate(p.paymentId)}>
      Marcar como pagado
    </Button>
  );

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

function PendingRefunds({ refunds }: { refunds: Refund[] }) {
  const markRefunded = useMarkRefunded();

  const action = (r: Refund) => (
    <Button
      size="sm"
      variant="secondary"
      disabled={markRefunded.isPending}
      onClick={() => markRefunded.mutate(r.paymentId)}
    >
      Marcar como reembolsado
    </Button>
  );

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

  return (
    <PageContainer>
      <PageHeader title="Pagos y reembolsos" description="Pagos pendientes a viajeros y reembolsos a compradores." />

      <QueueSection title="Pagos pendientes a viajeros" icon={Wallet} count={due.data?.length}>
        {due.isLoading ? (
          <ListSkeleton rows={3} />
        ) : due.isError ? (
          <ErrorState title="No se pudieron cargar los pagos pendientes" onRetry={() => void due.refetch()} />
        ) : (due.data ?? []).length === 0 ? (
          <EmptyState illustration={<SuccessIllustration />} title="Sin pagos pendientes" />
        ) : (
          <DuePayouts payouts={due.data ?? []} />
        )}
      </QueueSection>

      <QueueSection title="Reembolsos pendientes" icon={RotateCcw} count={refunds.data?.length}>
        {refunds.isLoading ? (
          <ListSkeleton rows={2} />
        ) : refunds.isError ? (
          <ErrorState title="No se pudieron cargar los reembolsos" onRetry={() => void refunds.refetch()} />
        ) : (refunds.data ?? []).length === 0 ? (
          <EmptyState
            compact
            illustration={<PaymentIllustration />}
            title="Sin reembolsos pendientes"
            className={EMPTY_BORDER}
          />
        ) : (
          <PendingRefunds refunds={refunds.data ?? []} />
        )}
      </QueueSection>

      <QueueSection title="Historial de pagos" icon={History} count={paid.data?.length}>
        {paid.isLoading ? (
          <ListSkeleton rows={2} />
        ) : paid.isError ? (
          <ErrorState title="No se pudo cargar el historial" onRetry={() => void paid.refetch()} />
        ) : (paid.data ?? []).length === 0 ? (
          <EmptyState
            compact
            illustration={<PaymentIllustration />}
            title="Sin pagos registrados"
            className={EMPTY_BORDER}
          />
        ) : (
          <PaidPayouts payouts={paid.data ?? []} />
        )}
      </QueueSection>
    </PageContainer>
  );
}
