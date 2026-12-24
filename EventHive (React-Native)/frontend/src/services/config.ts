import Constants from "expo-constants";
import { Platform } from "react-native";

import { useSettings } from "../state/settingsStore";

const API_PORT = 8094;

/**
 * The backend runs on the same PC as Expo, so its address is worked out from Expo's own.
 * That keeps working when the PC's IP changes, on Wi-Fi and over the USB cable.
 */
export function defaultServerUrl(): string {
  if (process.env.EXPO_PUBLIC_API_URL) return process.env.EXPO_PUBLIC_API_URL;
  const host = Platform.OS === "web" ? window.location.hostname : Constants.expoConfig?.hostUri?.split(":")[0];
  return `http://${host ?? "localhost"}:${API_PORT}`;
}

export function serverUrl(): string {
  return useSettings.getState().serverUrl || defaultServerUrl();
}

/** "192.168.1.5:8094/" becomes "http://192.168.1.5:8094". Null if it cannot be an address. */
export function cleanServerUrl(input: string): string | null {
  const text = input.trim().replace(/\/+$/, "");
  const url = /^https?:\/\//i.test(text) ? text : `http://${text}`;
  return /^https?:\/\/[a-z0-9.-]+(:\d{1,5})?$/i.test(url) ? url : null;
}
