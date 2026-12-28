/**
 * pushService.ts: gets this phone's push address and tells the backend about it.
 *
 * Layer:   service (the only code that touches expo-notifications)
 * Uses:    expo-notifications, expo-device, expo-constants, api.ts
 * Used by: usePushRegistration (after sign-in), AuthContext (to forget the phone at sign-out)
 * Why:     the backend already sends a message through Expo's push service whenever a booking changes. It needs this
 *          phone's token (ExponentPushToken[...]) to know where to send it. Push only works in a development build or a
 *          real app, never in Expo Go, and only on a real phone; anywhere else this quietly does nothing, because a missing
 *          push must never stop the app. The person is asked for permission once (Android 13+ asks at runtime).
 */
import Constants from "expo-constants";
import * as Device from "expo-device";
import * as Notifications from "expo-notifications";
import { Platform } from "react-native";

import { request } from "./api";

let registeredToken: string | null = null;

/** While the app is open, show a notice as a banner instead of silently dropping it. */
export function showNoticesWhileOpen(): void {
  Notifications.setNotificationHandler({
    handleNotification: async () => ({ shouldShowBanner: true, shouldShowList: true, shouldPlaySound: false, shouldSetBadge: false }),
  });
}

/** Asks permission, gets the token and registers it. Returns the token, or null when push is not possible here. */
export async function registerThisDevice(): Promise<string | null> {
  try {
    if (!Device.isDevice) return null; // an emulator has no push address
    if (Platform.OS === "android") {
      await Notifications.setNotificationChannelAsync("default", { name: "Bookings", importance: Notifications.AndroidImportance.HIGH, lightColor: "#0E7C70" });
    }
    let { status } = await Notifications.getPermissionsAsync();
    if (status !== "granted") status = (await Notifications.requestPermissionsAsync()).status;
    if (status !== "granted") return null;

    const projectId = Constants.expoConfig?.extra?.eas?.projectId ?? Constants.easConfig?.projectId;
    if (!projectId) return null;
    const token = (await Notifications.getExpoPushTokenAsync({ projectId })).data;
    await request<null>("POST", "/devices", { token, platform: Platform.OS });
    registeredToken = token;
    return token;
  } catch {
    return null; // Expo Go, no network, no Google services: push is simply off
  }
}

/** Sign-out: tell the backend to stop sending to this phone. Never throws. */
export async function forgetThisDevice(): Promise<void> {
  const token = registeredToken;
  registeredToken = null;
  if (!token) return;
  try {
    await request<null>("DELETE", "/devices", { token, platform: Platform.OS });
  } catch {
    // the token is dropped by the server the next time a push to it fails; nothing to do
  }
}

/** Calls `onOpen` when the person taps a notice (the app was closed or in the background). */
export function onNoticeTapped(onOpen: () => void): () => void {
  const sub = Notifications.addNotificationResponseReceivedListener(() => onOpen());
  return () => sub.remove();
}
