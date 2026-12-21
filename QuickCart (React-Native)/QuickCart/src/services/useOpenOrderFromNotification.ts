import * as Notifications from "expo-notifications";
import { router } from "expo-router";
import { useEffect } from "react";

// Notifications we have already acted on, so a screen that re-renders does not
// open the same order twice.
const handled = new Set<string>();

// When the customer taps an order notification, open that order.
//
// This hook is used by the products screen, which is only reached after login
// or fingerprint unlock. So tapping a notification can never skip the lock:
//  - app already open: the order opens on top of whatever screen is showing.
//  - app closed: it starts normally (login or fingerprint), lands on the
//    products screen, and then the order opens.
export function useOpenOrderFromNotification(enabled: boolean): void {
  const response = Notifications.useLastNotificationResponse();

  useEffect(() => {
    if (!enabled || !response) return;

    // Only a tap on the notification itself, not on some other action
    if (response.actionIdentifier !== Notifications.DEFAULT_ACTION_IDENTIFIER) {
      return;
    }

    const id = response.notification.request.identifier;
    if (handled.has(id)) return;

    const data = response.notification.request.content.data;
    if (data?.type !== "order" || data.orderId == null) return;

    handled.add(id);
    router.push({
      pathname: "/order-details",
      params: { orderId: String(data.orderId) },
    } as never);
  }, [enabled, response]);
}
