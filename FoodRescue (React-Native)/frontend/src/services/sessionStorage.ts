// Saves the login on the phone so the user stays logged in after closing the app.
// expo-secure-store keeps the data in the phone's secure storage (Android Keystore),
// which is the right place for a login token. Plain AsyncStorage is not encrypted.
import * as SecureStore from "expo-secure-store";

import { Session } from "../models/auth";
import { isTokenExpired } from "../utils/token";

const KEY = "foodrescue.session";

export async function saveSession(session: Session): Promise<void> {
  await SecureStore.setItemAsync(KEY, JSON.stringify(session));
}

// Returns the saved login, or null when there is none, it is damaged, or it has expired.
// An expired or damaged login is deleted so it is not tried again.
export async function loadSession(): Promise<Session | null> {
  try {
    const raw = await SecureStore.getItemAsync(KEY);
    if (!raw) return null;

    const session = JSON.parse(raw);
    if (!isSession(session) || isTokenExpired(session.token)) {
      await clearSession();
      return null;
    }
    return session;
  } catch {
    return null; // never block the app from starting because storage failed
  }
}

export async function clearSession(): Promise<void> {
  await SecureStore.deleteItemAsync(KEY);
}

// Checks the saved data really has the shape we expect (it might come from an older app version).
function isSession(value: any): value is Session {
  return (
    value !== null &&
    typeof value === "object" &&
    typeof value.token === "string" &&
    typeof value.userId === "number" &&
    typeof value.name === "string" &&
    (value.role === "DONOR" || value.role === "ORGANISATION" || value.role === "OPERATOR") &&
    (value.organisationId === null || typeof value.organisationId === "number")
  );
}
