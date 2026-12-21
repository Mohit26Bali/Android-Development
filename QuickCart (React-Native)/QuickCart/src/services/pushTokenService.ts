import * as SecureStore from "expo-secure-store";
import { Platform } from "react-native";

import { API_BASE_URL, readError } from "./api";
import { registerForPushNotifications } from "./notificationService";
import { getToken } from "./tokenService";

// The push token this phone last sent to the backend. We keep it so that
// logout can tell the backend "stop sending to this phone".
const SAVED_PUSH_TOKEN_KEY = "quickcart_push_token";

// True once this app run has already told the backend about its token, so
// opening the products screen again does not send it again.
let registeredThisRun = false;

// Called for a logged-in customer: ask permission, get the Expo push token,
// and save it on the backend. It never throws, because a notification problem
// must not stop the customer from shopping.
export async function registerDevicePushToken(): Promise<void> {
  if (registeredThisRun) return;

  // Push notifications only exist on a real Android or iOS app.
  if (Platform.OS !== "android" && Platform.OS !== "ios") return;

  try {
    const jwt = await getToken();
    if (!jwt) return;

    const expoPushToken = await registerForPushNotifications();

    const response = await fetch(`${API_BASE_URL}/customers/me/push-tokens`, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${jwt}`,
        "Content-Type": "application/json",
        Accept: "application/json",
      },
      body: JSON.stringify({
        expoPushToken,
        devicePlatform: Platform.OS === "android" ? "ANDROID" : "IOS",
      }),
    });

    if (!response.ok) {
      throw new Error(
        await readError(
          response,
          `Push token registration failed. HTTP ${response.status}`,
        ),
      );
    }

    await SecureStore.setItemAsync(SAVED_PUSH_TOKEN_KEY, expoPushToken);
    registeredThisRun = true;
  } catch (error) {
    console.log("Push registration skipped:", error);
  }
}

// Called on logout, BEFORE the login token is deleted (the backend needs it).
// Marks this phone's token inactive so the next person who logs in on this
// phone does not receive the previous customer's order notifications.
export async function unregisterDevicePushToken(): Promise<void> {
  registeredThisRun = false;

  if (Platform.OS !== "android" && Platform.OS !== "ios") return;

  try {
    const savedToken = await SecureStore.getItemAsync(SAVED_PUSH_TOKEN_KEY);
    const jwt = await getToken();

    if (savedToken && jwt) {
      await fetch(
        `${API_BASE_URL}/customers/me/push-tokens?expoPushToken=${encodeURIComponent(savedToken)}`,
        {
          method: "DELETE",
          headers: { Authorization: `Bearer ${jwt}` },
        },
      );
    }

    await SecureStore.deleteItemAsync(SAVED_PUSH_TOKEN_KEY);
  } catch (error) {
    console.log("Push unregister skipped:", error);
  }
}
