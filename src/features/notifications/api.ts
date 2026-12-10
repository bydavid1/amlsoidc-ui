"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { z } from "zod";
import { apiGet, apiPost } from "@/lib/api/client";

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
  async list(unreadOnly = false): Promise<AppNotification[]> {
    return z
      .array(notificationSchema)
      .parse(await apiGet<AppNotification[]>("/notifications", { limit: 50, unreadOnly }));
  },
  markRead(id: string): Promise<unknown> {
    return apiPost(`/notifications/${id}/read`);
  },
};

export function useNotifications() {
  return useQuery({
    queryKey: ["notifications", "mine"],
    queryFn: () => notificationsApi.list(),
    refetchInterval: 30_000,
  });
}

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
