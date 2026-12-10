"use client";

import {
  Ban,
  Gauge,
  IdCard,
  Inbox,
  ListChecks,
  ListOrdered,
  Package,
  RotateCcw,
  ShieldAlert,
  ShieldCheck,
  UserX,
  Wallet,
  type LucideIcon,
} from "lucide-react";
import { StatCard } from "@/components/data/stat-card";
import { EmptyState } from "@/components/feedback/empty-state";
import { ErrorState } from "@/components/feedback/error-state";
import { type IconTileTone } from "@/components/feedback/icon-tile";
import { ShieldIllustration } from "@/components/illustrations/spot";
import { PageContainer } from "@/components/layout/page-container";
import { PageHeader } from "@/components/layout/page-header";
import { Skeleton } from "@/components/ui/skeleton";
import {
  useAdminModerationSummary,
  useAdminOrdersSummary,
  useDisputesHead,
  usePayoutsHead,
  useRefundsHead,
} from "@/features/admin/api";
import { canAccessPath } from "@/features/admin/access";
import {
  DashboardCard,
  hasPendingWork,
  moderationCards,
  ordersCards,
  PendingCard,
  pendingCards,
  PendingSource,
} from "@/features/admin/dashboard-cards";
import { headCountLabel } from "@/features/admin/pagination";
import { useAuth } from "@/features/auth/auth-provider";
import { FlowStepBadge, QueueSection, SectionCard } from "./admin-ui";

/** Icono y tono por tarjeta (solo presentación). */
const CARD_ICONS: Record<string, { icon: LucideIcon; tone?: IconTileTone }> = {
  "blocklist-count": { icon: Ban, tone: "neutral" },
  "travelers-limit-override": { icon: Gauge, tone: "neutral" },
  "users-suspended": { icon: UserX, tone: "neutral" },
};

function cardIcon(card: DashboardCard): { icon: LucideIcon; tone?: IconTileTone } {
  if (card.id.startsWith("orders-flow-")) return { icon: Package };
  return CARD_ICONS[card.id] ?? { icon: ListOrdered, tone: "neutral" };
}

function CardsGrid({ cards }: { cards: DashboardCard[] }) {
  return (
    <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
      {cards.map((card) => {
        const { icon, tone } = cardIcon(card);
        return (
          <StatCard
            key={card.id}
            label={card.label}
            value={card.value}
            hint={card.hint}
            icon={icon}
            tone={tone}
            href={card.href}
          />
        );
      })}
    </div>
  );
}

function CardsSkeleton({ count }: { count: number }) {
  return (
    <div aria-busy aria-label="Cargando" className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
      {Array.from({ length: count }).map((_, i) => (
        <Skeleton key={i} className="h-[124px] w-full rounded-[24px]" />
      ))}
    </div>
  );
}

const PENDING_ICONS: Record<string, LucideIcon> = {
  "payouts-due": Wallet,
  "refunds-due": RotateCcw,
  "disputes-open": ShieldAlert,
  "kyc-pending": IdCard,
  "orders-pending-action": ListChecks,
};

/** Estado de una consulta como fuente de tarjeta. */
function sourceOf<T>(
  query: { isPending: boolean; isError: boolean; data: T | undefined },
  value: (data: T) => string | number | undefined,
): PendingSource {
  if (query.data !== undefined) {
    const v = value(query.data);
    if (v !== undefined) return { state: "ready", value: v };
  }
  if (query.isError) return { state: "error" };
  return { state: "loading" };
}

function PendingGrid({ cards }: { cards: PendingCard[] }) {
  return (
    <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
      {cards.map((card) => {
        const icon = PENDING_ICONS[card.id] ?? ListChecks;
        if (card.source.state === "loading") {
          return <Skeleton key={card.id} aria-label="Cargando" className="h-[124px] w-full rounded-[24px]" />;
        }
        const active = hasPendingWork(card.source);
        return (
          <StatCard
            key={card.id}
            label={card.label}
            value={card.source.state === "ready" ? card.source.value : "—"}
            hint={card.source.state === "error" ? "No se pudo cargar. Se reintenta en 30 segundos." : undefined}
            icon={icon}
            tone={active ? "primary" : "neutral"}
            href={card.href}
          />
        );
      })}
    </div>
  );
}

/**
 * Home del admin: junta las tarjetas de cada dominio (cada builder vive en
 * dashboard-cards.ts) y las filtra por rol acá, en UN solo lugar genérico —
 * sumar un dominio nuevo (disputas, etc.) es agregar su builder + su query,
 * no tocar este filtro.
 */
export function Dashboard() {
  const { hasRole } = useAuth();
  const canAccess = (href: string) => canAccessPath(href, hasRole);
  // Mismo filtro que la barra lateral: cada fuente se consulta solo si el rol entra en su sección.
  const canSeeOrders = canAccess("/admin/operacion");
  const canSeeModeration = canAccess("/admin/kyc");

  const ordersSummary = useAdminOrdersSummary(canSeeOrders);
  const moderationSummary = useAdminModerationSummary(canSeeModeration);
  const payoutsDue = usePayoutsHead("DUE", canAccess("/admin/payouts"));
  const refundsDue = useRefundsHead(canAccess("/admin/payouts"));
  const disputesOpen = useDisputesHead("OPEN", canAccess("/admin/disputas"));

  const pending = pendingCards(
    {
      payoutsDue: sourceOf(payoutsDue, headCountLabel),
      refundsDue: sourceOf(refundsDue, headCountLabel),
      disputesOpen: sourceOf(disputesOpen, headCountLabel),
      kycPending: sourceOf(moderationSummary, (d) => d.kycPendingCount),
      ordersPendingAction: sourceOf(ordersSummary, (d) => d.pendingActionCount),
    },
    canAccess,
  );

  const visibleFor = (cards: DashboardCard[]) =>
    cards.filter((card) => hasRole("ADMIN") || hasRole(card.requiredRole));

  const orderCards = visibleFor(ordersSummary.data ? ordersCards(ordersSummary.data) : []);
  const moderationCardsVisible = visibleFor(
    moderationSummary.data ? moderationCards(moderationSummary.data) : [],
  );

  return (
    <PageContainer>
      <PageHeader title="Inicio" description="Métricas de la operación. Se actualizan cada 30 segundos." />

      {pending.length > 0 && (
        <QueueSection title="Pendientes" icon={Inbox}>
          <PendingGrid cards={pending} />
        </QueueSection>
      )}

      {pending.length === 0 && !canSeeOrders && !canSeeModeration && (
        <EmptyState
          illustration={<ShieldIllustration />}
          title="Sin métricas para tu rol"
          description="Accede a tus secciones desde el menú."
        />
      )}

      {canSeeOrders && (
        <QueueSection title="Pedidos" icon={Package}>
          {ordersSummary.isLoading ? (
            <CardsSkeleton count={1} />
          ) : ordersSummary.isError ? (
            <ErrorState
              title="No se pudieron cargar las métricas de pedidos"
              error={ordersSummary.error}
              onRetry={() => void ordersSummary.refetch()}
            />
          ) : (
            <CardsGrid cards={orderCards} />
          )}
        </QueueSection>
      )}

      {canSeeModeration && (
        <QueueSection title="Riesgo y cumplimiento" icon={ShieldCheck}>
          {moderationSummary.isLoading ? (
            <CardsSkeleton count={3} />
          ) : moderationSummary.isError ? (
            <ErrorState
              title="No se pudieron cargar las métricas de riesgo"
              error={moderationSummary.error}
              onRetry={() => void moderationSummary.refetch()}
            />
          ) : (
            <CardsGrid cards={moderationCardsVisible} />
          )}
        </QueueSection>
      )}

      {ordersSummary.data && ordersSummary.data.byStep.length > 0 && (
        <SectionCard title="Pedidos por estado" icon={ListOrdered}>
          <ul className="divide-y divide-hairline-soft">
            {ordersSummary.data.byStep.map((row) => (
              <li key={row.step} className="flex items-center justify-between gap-4 py-3">
                <FlowStepBadge step={row.step} />
                <span className="number-display text-base text-ink">{row.count}</span>
              </li>
            ))}
          </ul>
        </SectionCard>
      )}
    </PageContainer>
  );
}
