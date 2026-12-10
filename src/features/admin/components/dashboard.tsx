"use client";

import {
  Ban,
  Gauge,
  IdCard,
  ListChecks,
  ListOrdered,
  Package,
  ShieldCheck,
  UserX,
  type LucideIcon,
} from "lucide-react";
import { StatCard } from "@/components/data/stat-card";
import { EmptyState } from "@/components/feedback/empty-state";
import { ErrorState } from "@/components/feedback/error-state";
import { type IconTileTone } from "@/components/feedback/icon-tile";
import { ShieldIllustration } from "@/components/illustrations/spot";
import { PageContainer } from "@/components/layout/page-container";
import { PageHeader } from "@/components/layout/page-header";
import { OrderStatusBadge } from "@/components/status/order-status-badge";
import { Skeleton } from "@/components/ui/skeleton";
import { useAdminModerationSummary, useAdminOrdersSummary } from "@/features/admin/api";
import { DashboardCard, moderationCards, ordersCards } from "@/features/admin/dashboard-cards";
import { useAuth } from "@/features/auth/auth-provider";
import { QueueSection, SectionCard } from "./admin-ui";

/** Icono y tono por tarjeta (solo presentación). */
const CARD_ICONS: Record<string, { icon: LucideIcon; tone?: IconTileTone }> = {
  "orders-pending-action": { icon: ListChecks },
  "kyc-pending": { icon: IdCard },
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

/**
 * Home del admin: junta las tarjetas de cada dominio (cada builder vive en
 * dashboard-cards.ts) y las filtra por rol acá, en UN solo lugar genérico —
 * sumar un dominio nuevo (disputas, etc.) es agregar su builder + su query,
 * no tocar este filtro.
 */
export function Dashboard() {
  const { hasRole } = useAuth();
  const canSeeOrders = hasRole("ADMIN") || hasRole("OPS_AGENT");
  const canSeeModeration = hasRole("ADMIN") || hasRole("RIESGO_LEGAL");

  const ordersSummary = useAdminOrdersSummary(canSeeOrders);
  const moderationSummary = useAdminModerationSummary(canSeeModeration);

  const visibleFor = (cards: DashboardCard[]) =>
    cards.filter((card) => hasRole("ADMIN") || hasRole(card.requiredRole));

  const orderCards = visibleFor(ordersSummary.data ? ordersCards(ordersSummary.data) : []);
  const moderationCardsVisible = visibleFor(
    moderationSummary.data ? moderationCards(moderationSummary.data) : [],
  );

  return (
    <PageContainer>
      <PageHeader title="Inicio" description="Métricas de la operación. Se actualizan cada 30 segundos." />

      {!canSeeOrders && !canSeeModeration && (
        <EmptyState
          illustration={<ShieldIllustration />}
          title="Sin métricas para tu rol"
          description="Accede a tus secciones desde el menú."
        />
      )}

      {canSeeOrders && (
        <QueueSection title="Pedidos" icon={Package}>
          {ordersSummary.isLoading ? (
            <CardsSkeleton count={2} />
          ) : ordersSummary.isError ? (
            <ErrorState
              title="No se pudieron cargar las métricas de pedidos"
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
            <CardsSkeleton count={4} />
          ) : moderationSummary.isError ? (
            <ErrorState
              title="No se pudieron cargar las métricas de riesgo"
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
                <OrderStatusBadge status={row.step} />
                <span className="number-display text-base text-ink">{row.count}</span>
              </li>
            ))}
          </ul>
        </SectionCard>
      )}
    </PageContainer>
  );
}
