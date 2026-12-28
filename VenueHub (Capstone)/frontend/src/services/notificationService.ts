/**
 * notificationService.ts: the notification calls.
 *
 * Layer:   service
 * Uses:    api.ts, models/notification
 * Used by: useNotifications, useUnreadNotifications
 * Why:     the list, the unread count (for the bell's dot) and marking one as read.
 */
import { AppNotification } from "../models/notification";
import { request } from "./api";

export function listNotifications(): Promise<AppNotification[]> {
  return request<AppNotification[]>("GET", "/notifications");
}

export async function unreadCount(): Promise<number> {
  const answer = await request<{ unread: number }>("GET", "/notifications/unread-count");
  return answer.unread;
}

export function markRead(id: number): Promise<AppNotification> {
  return request<AppNotification>("PATCH", `/notifications/${id}/read`);
}
