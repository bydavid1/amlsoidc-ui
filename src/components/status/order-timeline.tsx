import { format, formatDistanceToNow } from "date-fns";
import { es } from "date-fns/locale";
import {
  AlertTriangle,
  BadgeCheck,
  CircleAlert,
  Clock,
  CreditCard,
  Flag,
  MapPin,
  Building2,
  Package,
  PackageCheck,
  PackageSearch,
  PartyPopper,
  Plane,
  Search,
  UserCheck,
  Truck,
  XCircle,
  type LucideIcon,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { statusLabel } from "./order-status";

export interface TimelineEntry {
  fromState: string | null;
  toState: string;
  actor: string | null;
  occurredAt: string;
}

type Tone = "neutral" | "progress" | "success" | "danger";

/** Icono + tono por estado (incluye el sub-flujo `fulfillment:*`). */
const STATE_VISUALS: Record<string, { icon: LucideIcon; tone: Tone }> = {
  PENDING_ASSIGNMENT: { icon: Search, tone: "neutral" },
  ASSIGNED: { icon: UserCheck, tone: "progress" },
  SOURCING: { icon: Package, tone: "progress" },
  IN_TRANSIT: { icon: Plane, tone: "progress" },
  READY_FOR_DELIVERY: { icon: MapPin, tone: "progress" },
  DELIVERED: { icon: PartyPopper, tone: "success" },
  COMPLETED: { icon: BadgeCheck, tone: "success" },
  DELIVERY_FAILED: { icon: CircleAlert, tone: "danger" },
  DISPUTED: { icon: AlertTriangle, tone: "danger" },
  CANCELLED: { icon: XCircle, tone: "danger" },
  EXPIRED: { icon: XCircle, tone: "danger" },
  // sub-flujo del Fulfillment
  AWAITING_PURCHASE: { icon: Clock, tone: "progress" },
  PURCHASED: { icon: CreditCard, tone: "progress" },
  TRACKING_REGISTERED: { icon: PackageSearch, tone: "progress" },
  RECEIVED_BY_TRAVELER: { icon: PackageCheck, tone: "progress" },
  HUB_RECEIVED_BY_BRINGO: { icon: Building2, tone: "progress" },
  DISPATCHED_TO_BUYER: { icon: Truck, tone: "progress" },
};

/**
 * Evento más reciente: tinte primario o fondo neutro. Los semánticos tiñen
 * solo el icono, nunca el fondo (regla del design system).
 */
const TONE_LATEST: Record<Tone, string> = {
  neutral: "bg-surface-strong text-ink",
  progress: "bg-primary-soft text-primary",
  success: "bg-surface-strong text-semantic-up",
  danger: "bg-surface-strong text-semantic-down",
};

/** 'buyer:<id>' → etiqueta humana. */
function actorLabel(actor: string | null): string | null {
  if (!actor) return null;
  if (actor.startsWith("buyer:")) return "por el comprador";
  if (actor.startsWith("traveler:")) return "por el viajero";
  if (actor.startsWith("admin:")) return "por el equipo de Bringo";
  if (actor.startsWith("system")) return "automático";
  if (actor.startsWith("user:")) return "por un participante";
  return null;
}

/**
 * Timeline del pedido estilo tracking de paquetería: el evento más reciente
 * arriba y destacado; cada paso con su icono, quién lo hizo y hace cuánto.
 * Las entradas `fulfillment:*` (sub-flujo, nivel 2) se marcan como detalle.
 */
export function OrderTimeline({ entries }: { entries: TimelineEntry[] }) {
  if (entries.length === 0) {
    return <p className="body-sm text-body-text">Sin movimientos registrados.</p>;
  }

  // más reciente primero, como un tracker de envíos
  const ordered = [...entries].reverse();

  return (
    <ol>
      {ordered.map((entry, index) => {
        const isFulfillment = entry.toState.startsWith("fulfillment:");
        const state = isFulfillment ? entry.toState.replace("fulfillment:", "") : entry.toState;
        const visual = STATE_VISUALS[state] ?? { icon: Flag, tone: "neutral" as Tone };
        const Icon = visual.icon;
        const isLatest = index === 0;
        const isLast = index === ordered.length - 1;
        const when = new Date(entry.occurredAt);
        const actor = actorLabel(entry.actor);

        return (
          <li key={`${entry.toState}-${entry.occurredAt}-${index}`} className="relative flex gap-4">
            {/* carril: icono + conector */}
            <div className="flex w-10 shrink-0 flex-col items-center">
              <span
                aria-hidden
                className={cn(
                  "flex shrink-0 items-center justify-center",
                  isLatest
                    ? cn("size-10 rounded-[12px]", TONE_LATEST[visual.tone])
                    : "size-8 rounded-[10px] border border-hairline bg-background text-body-text",
                  isFulfillment && !isLatest && "size-7",
                )}
              >
                <Icon className={isLatest ? "size-5" : "size-4"} />
              </span>
              {!isLast && <span aria-hidden className="my-1 w-px flex-1 bg-hairline" />}
            </div>

            {/* contenido */}
            <div className={cn("min-w-0 flex-1 pb-6", isLast && "pb-0", !isLatest && "pt-1")}>
              <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
                <p
                  className={cn(
                    "text-ink",
                    isLatest ? "title-sm" : "body-sm font-medium",
                    isFulfillment && !isLatest && "text-body-text",
                  )}
                >
                  {statusLabel(state)}
                </p>
                {isLatest && (
                  <span className="inline-flex h-6 items-center rounded-full bg-primary-soft px-2.5 text-xs font-medium text-primary">
                    Estado actual
                  </span>
                )}
              </div>
              <p className="caption text-body-text">
                {formatDistanceToNow(when, { addSuffix: true, locale: es })}
                {actor && <> · {actor}</>}
              </p>
              <p className="caption text-muted-foreground tabular-nums">
                <time dateTime={entry.occurredAt}>
                  {format(when, "d MMM yyyy, h:mm a", { locale: es })}
                </time>
              </p>
            </div>
          </li>
        );
      })}
    </ol>
  );
}
