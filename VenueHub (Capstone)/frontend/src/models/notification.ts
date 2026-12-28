/**
 * notification.ts: a notice for the signed-in member (types only).
 *
 * Layer:   model
 * Used by: notificationService, useNotifications, NotificationsScreen
 * Why:     matches the backend's NotificationResponse.
 */
export interface AppNotification {
  id: number;
  title: string;
  body: string;
  createdAt: string;
  read: boolean;
}
