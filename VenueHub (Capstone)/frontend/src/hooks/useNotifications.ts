/**
 * useNotifications.ts: the notification list, and the bell's "anything unread" flag.
 *
 * Layer:   hook
 * Uses:    useAsyncData, services/notificationService
 * Used by: NotificationsScreen (list), FacilitiesScreen (the unread flag)
 * Why:     opening a notice marks it read, and the list updates at once without waiting for the server.
 */
import { useCallback, useState } from "react";

import { listNotifications, markRead, unreadCount } from "../services/notificationService";
import { useAsyncData } from "./useAsyncData";

export function useNotifications() {
  const state = useAsyncData(listNotifications, []);
  const [opened, setOpened] = useState<number[]>([]);

  const open = useCallback((id: number) => {
    setOpened((ids) => [...ids, id]);
    void markRead(id).catch(() => undefined); // a failed mark only means it shows unread next time
  }, []);

  const items = (state.data ?? []).map((n) => (opened.includes(n.id) ? { ...n, read: true } : n));
  return { ...state, items, open };
}

export function useUnreadNotifications() {
  const { data, refresh } = useAsyncData(unreadCount, []);
  return { unread: (data ?? 0) > 0, refresh };
}
