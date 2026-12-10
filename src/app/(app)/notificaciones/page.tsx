"use client";

import { differenceInDays, format, formatDistanceToNowStrict } from "date-fns";
import { es } from "date-fns/locale";
import {
  Bell,
  ChevronRight,
  CircleCheck,
  CircleX,
  Clock,
  PackageCheck,
  Plane,
  RefreshCw,
  ShoppingCart,
  TriangleAlert,
  Truck,
  UserCheck,
  Warehouse,
  type LucideIcon,
} from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ListCard } from "@/components/data/list-card";
import { EmptyState } from "@/components/feedback/empty-state";
import { ErrorState } from "@/components/feedback/error-state";
import { IconTile } from "@/components/feedback/icon-tile";
import { ListSkeleton } from "@/components/feedback/list-skeleton";
import { BellIllustration } from "@/components/illustrations/spot";
import { PageContainer } from "@/components/layout/page-container";
import { PageHeader } from "@/components/layout/page-header";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/features/auth/auth-provider";
import {
  describeNotification,
  useMarkNotificationRead,
  useNotifications,
  type AppNotification,
} from "@/features/notifications/api";
import { notificationOrderState } from "@/features/notifications/describe";
import { cn } from "@/lib/utils";

/** Icono por estado destino de `ORDER_STATUS_CHANGED`. */
const STATE_ICONS: Record<string, LucideIcon> = {
  ASSIGNED: UserCheck,
  SOURCING: ShoppingCart,
  AWAITING_PURCHASE: ShoppingCart,
  PURCHASED: ShoppingCart,
  TRACKING_REGISTERED: Truck,
  RECEIVED_BY_TRAVELER: PackageCheck,
  IN_TRANSIT: Plane,
  HUB_RECEIVED_BY_BRINGO: Warehouse,
  READY_FOR_DELIVERY: Warehouse,
  DISPATCHED_TO_BUYER: Truck,
  DELIVERED: CircleCheck,
  COMPLETED: CircleCheck,
  DELIVERY_FAILED: TriangleAlert,
  DISPUTED: TriangleAlert,
  CANCELLED: CircleX,
  EXPIRED: Clock,
};

function notificationIcon(n: AppNotification): LucideIcon {
  switch (n.type) {
    case "TRAVELER_ASSIGNED":
      return UserCheck;
    case "ORDER_STATUS_CHANGED":
      return STATE_ICONS[notificationOrderState(n) ?? ""] ?? RefreshCw;
    case "ASSIGNMENT_CANCELLED":
      return CircleX;
    default:
      return Bell;
  }
}

/** Relativa en la última semana («hace 2 horas»); fecha corta después («3 dic 2026»). */
function formatWhen(iso: string): string {
  const date = new Date(iso);
  if (differenceInDays(new Date(), date) < 7) {
    return formatDistanceToNowStrict(date, { addSuffix: true, locale: es });
  }
  return format(date, "d MMM yyyy", { locale: es });
}

function NotificationRow({ notification, onOpen }: { notification: AppNotification; onOpen: () => void }) {
  const { text } = describeNotification(notification);
  const unread = notification.readAt === null;
  const created = new Date(notification.createdAt);

  return (
    <li>
      <button
        type="button"
        onClick={onOpen}
        className={cn(
          "flex w-full items-center gap-4 px-4 py-4 text-left transition-colors sm:px-5",
          "hover:bg-surface-soft focus-visible:bg-surface-soft focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-primary",
        )}
      >
        <IconTile icon={notificationIcon(notification)} tone={unread ? "primary" : "neutral"} />
        <div className="min-w-0 flex-1 space-y-0.5">
          <p className={cn("body-md", unread ? "font-semibold text-ink" : "text-body-text")}>
            {unread && <span className="sr-only">No leída: </span>}
            {text}
          </p>
          <time
            dateTime={notification.createdAt}
            title={format(created, "d 'de' MMMM yyyy, HH:mm", { locale: es })}
            className="caption text-muted-foreground"
          >
            {formatWhen(notification.createdAt)}
          </time>
        </div>
        {unread && <span aria-hidden className="size-2.5 shrink-0 rounded-full bg-primary" />}
        <ChevronRight aria-hidden className="size-5 shrink-0 text-muted-soft" />
      </button>
    </li>
  );
}

export default function NotificationsPage() {
  const query = useNotifications();
  const markRead = useMarkNotificationRead();
  const router = useRouter();
  const { hasRole } = useAuth();

  // cuenta lo cargado; con más páginas en la API se marca como mínimo («12+ sin leer»)
  const unreadCount = query.data?.filter((n) => n.readAt === null).length ?? 0;
  const unreadLabel = `${unreadCount}${query.hasNextPage ? "+" : ""} sin leer`;

  const emptyAction = hasRole("BUYER") ? (
    <Button asChild variant="outline">
      <Link href="/comprar">Ver pedidos</Link>
    </Button>
  ) : hasRole("TRAVELER") ? (
    <Button asChild variant="outline">
      <Link href="/viajar">Ver viajes</Link>
    </Button>
  ) : undefined;

  return (
    <PageContainer size="narrow">
      <PageHeader
        title="Notificaciones"
        description={unreadCount > 0 ? unreadLabel : undefined}
      />

      {query.isLoading && <ListSkeleton rows={4} />}

      {query.isError && (
        <ErrorState
          title="No se pudieron cargar las notificaciones"
          error={query.error}
          onRetry={() => void query.refetch()}
        />
      )}

      {query.isSuccess && query.data.length === 0 && (
        <EmptyState
          illustration={<BellIllustration />}
          title="Sin notificaciones"
          description="Avisos de asignación y cambios de estado de pedidos."
          action={emptyAction}
        />
      )}

      {query.isSuccess && query.data.length > 0 && (
        <div className="space-y-4">
          <ListCard>
            {query.data.map((n) => (
              <NotificationRow
                key={n.id}
                notification={n}
                onOpen={() => {
                  if (n.readAt === null) markRead.mutate(n.id);
                  router.push(describeNotification(n).href);
                }}
              />
            ))}
          </ListCard>
          {query.hasNextPage && (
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
      )}
    </PageContainer>
  );
}
