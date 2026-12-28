/**
 * introStorage.ts: remembers that the welcome tour was shown, so it appears once per install.
 *
 * Layer:   service (storage)
 * Uses:    expo-secure-store
 * Used by: AuthContext (read at start, written when the tour is finished or skipped)
 * Why:     a tour that repeats at every launch is an annoyance. The flag is not sensitive; secure storage is simply what the
 *          app already uses, so no second storage library is needed. Clearing the app's data shows the tour again.
 */
import * as SecureStore from "expo-secure-store";

const KEY = "venuehub.intro";

export async function hasSeenIntro(): Promise<boolean> {
  try {
    return (await SecureStore.getItemAsync(KEY)) === "seen";
  } catch {
    return true; // if storage fails, never trap the person in a tour
  }
}

export async function markIntroSeen(): Promise<void> {
  try {
    await SecureStore.setItemAsync(KEY, "seen");
  } catch {
    // the tour may show once more next time; harmless
  }
}
