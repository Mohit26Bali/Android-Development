/**
 * sessionStorage.ts: saves the sign-in on the phone so the person stays signed in after closing the app.
 *
 * Layer:   service (the only code that touches the phone's secure storage)
 * Uses:    expo-secure-store, utils/token.ts (to drop an expired login), models/auth.ts
 * Used by: AuthContext.tsx (loads at start, saves after sign-in, clears on sign-out)
 * Why:     expo-secure-store keeps the data in the phone's secure storage (Android Keystore), which is
 *          the right place for a login token. Plain AsyncStorage is not encrypted.
 */
import * as SecureStore from "expo-secure-store";

import { Session } from "../models/auth";
import { isTokenExpired } from "../utils/token";

const KEY = "venuehub.session";

export async function saveSession(session: Session): Promise<void> {
  await SecureStore.setItemAsync(KEY, JSON.stringify(session));
}

/**
 * The saved sign-in, or null when there is none, it is damaged, or it has expired.
 * A damaged or expired one is deleted so it is not tried again.
 */
export async function loadSession(): Promise<Session | null> {
  try {
    const raw = await SecureStore.getItemAsync(KEY);
    if (!raw) return null;

    const session: unknown = JSON.parse(raw);
    if (!isSession(session) || isTokenExpired(session.token)) {
      await clearSession();
      return null;
    }
    return session;
  } catch {
    return null; // never stop the app from starting because storage failed
  }
}

export async function clearSession(): Promise<void> {
  await SecureStore.deleteItemAsync(KEY);
}

// Checks the saved data really has the shape we expect (it might come from an older app version).
function isSession(value: unknown): value is Session {
  if (value === null || typeof value !== "object") return false;
  const v = value as Record<string, unknown>;
  return (
    typeof v.token === "string" &&
    typeof v.userId === "number" &&
    typeof v.name === "string" &&
    (v.role === "MEMBER" || v.role === "ADMIN") &&
    typeof v.onboardingDone === "boolean"
  );
}
