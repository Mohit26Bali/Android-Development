/**
 * serverAddress.ts: the backend address the person chose, kept on the phone, and a check that an address answers.
 *
 * Layer:   service (the only code that saves it and probes an address)
 * Uses:    expo-secure-store, config.ts, utils/apiUrl
 * Used by: AuthContext (loads it at start), useServerAddress (the sign-in screen's "Server address")
 * Why:     a phone cannot know a backend that is on someone else's PC. Typing the address once, saved here, makes the same app
 *          work on any network without a new build. An address is only saved after it has answered the health check, so a
 *          typo can never lock someone out. "Automatic" removes the saved address again.
 */
import * as SecureStore from "expo-secure-store";

import { applySavedAddress } from "./config";
import { API_PREFIX } from "./config";

const KEY = "venuehub.serverAddress";

/** Called once at start: applies the saved address, if there is one. Never throws. */
export async function loadServerAddress(): Promise<void> {
  try {
    applySavedAddress(await SecureStore.getItemAsync(KEY));
  } catch {
    applySavedAddress(null);
  }
}

export async function saveServerAddress(address: string): Promise<void> {
  await SecureStore.setItemAsync(KEY, address);
  applySavedAddress(address);
}

export async function clearServerAddress(): Promise<void> {
  await SecureStore.deleteItemAsync(KEY);
  applySavedAddress(null);
}

/** Does something at this address answer like VenueHub? Returns null when yes, or a short reason when not. */
export async function probeServer(address: string): Promise<string | null> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 5000);
  try {
    const response = await fetch(`${address}${API_PREFIX}/health`, { signal: controller.signal });
    if (!response.ok) return `The server answered with HTTP ${response.status}.`;
    const body = (await response.json()) as { status?: string };
    return body.status === "UP" ? null : "That server answered, but it is not VenueHub.";
  } catch (e) {
    return e instanceof Error && e.name === "AbortError" ? "No answer within 5 seconds." : "Could not connect to it.";
  } finally {
    clearTimeout(timer);
  }
}
