"use client";

import {
  type InfiniteData,
  useInfiniteQuery,
  useMutation,
  useQueryClient,
} from "@tanstack/react-query";
import { z } from "zod";
import { apiGetWithMeta, apiPost } from "@/lib/api/client";
import type { CursorPage } from "@/lib/api/types";

export { describeNotification } from "./describe";

export const notificationSchema = z.object({
  id: z.string(),
  type: z.string(),
  payload: z.record(z.string(), z.unknown()),
  readAt: z.string().nullable(),
  createdAt: z.string(),
});
export type AppNotification = z.infer<typeof notificationSchema>;

export const notificationsApi = {
  /** Más recientes primero; pagina con `meta.nextCursor` (R-06). */
  async list(params: {
    limit: number;
    cursor?: string;
    unreadOnly?: boolean;
  }): Promise<CursorPage<AppNotification>> {
    const { limit, cursor, unreadOnly } = params;
    const { data, meta } = await apiGetWithMeta<AppNotification[]>("/notifications", {
      limit,
      cursor,
      ...(unreadOnly ? { unreadOnly: true } : {}),
    });
    return {
      items: z.array(notificationSchema).parse(data),
      nextCursor: meta.nextCursor ?? null,
    };
  },
  markRead(id: string): Promise<unknown> {
    return apiPost(`/notifications/${id}/read`);
  },
};

/**
 * Tamaño de página. Se mantiene en 50 (el tope de la consulta sin paginar) para
 * que el contador de la campana, que deriva de esta misma consulta, no cambie.
 */
const NOTIFICATIONS_PAGE_SIZE = 50;

/** Une las páginas cargadas; descarta repetidos si una página se desplazó entre peticiones. */
function flattenNotificationPages(
  data: InfiniteData<CursorPage<AppNotification>, string | null>,
): AppNotification[] {
  const seen = new Set<string>();
  const items: AppNotification[] = [];
  for (const page of data.pages) {
    for (const item of page.items) {
      if (seen.has(item.id)) continue;
      seen.add(item.id);
      items.push(item);
    }
  }
  return items;
}

/**
 * Bandeja paginada por cursor. `data` es la lista de las páginas cargadas;
 * `hasNextPage` indica que hay más en la API. La campana (`useUnreadCount`) y
 * la bandeja comparten esta consulta.
 */
export function useNotifications() {
  return useInfiniteQuery({
    queryKey: ["notifications", "mine", "pages"],
    queryFn: ({ pageParam }) =>
      notificationsApi.list({ limit: NOTIFICATIONS_PAGE_SIZE, cursor: pageParam ?? undefined }),
    initialPageParam: null as string | null,
    getNextPageParam: (last) => last.nextCursor,
    select: flattenNotificationPages,
    refetchInterval: 30_000,
  });
}

/** No leídas entre las notificaciones cargadas (sin petición extra). */
export function useUnreadCount(): number {
  const { data } = useNotifications();
  return data?.filter((n) => n.readAt === null).length ?? 0;
}

export function useMarkNotificationRead() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: notificationsApi.markRead,
    onSettled: () => {
      void queryClient.invalidateQueries({ queryKey: ["notifications"] });
    },
  });
}
