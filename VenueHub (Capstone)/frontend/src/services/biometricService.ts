/**
 * biometricService.ts: fingerprint / face / screen-lock unlock for a saved login.
 *
 * Layer:   service (the only code that touches expo-local-authentication)
 * Uses:    expo-local-authentication, expo-secure-store
 * Used by: AuthContext (locked at start), useBiometricSetting (the Account switch), useBiometricLogin (sign-in screen), useUnlock
 * Why:     the login token lasts one hour, so a fingerprint that only guarded the token would stop helping after that. When the
 *          person turns fingerprint sign-in on, the email and password (checked against the server first) are saved in the
 *          phone's secure storage, and the phone's own prompt ("is it really you?", fingerprint, face or screen lock) releases
 *          them at the sign-in screen. The app never sees the fingerprint, only yes or no. Turning it off deletes the saved
 *          login. If the phone has no fingerprint or lock set up, the choice is not offered. Works in Expo Go.
 */
import * as LocalAuthentication from "expo-local-authentication";
import * as SecureStore from "expo-secure-store";

const KEY = "venuehub.biometric";

/** What is kept for fingerprint sign-in. It lives in the phone's secure storage (Android Keystore), nowhere else. */
export interface SavedLogin {
  email: string;
  password: string;
}

/** True when the phone has the hardware AND the person has set up a fingerprint, face or screen lock. */
export async function biometricAvailable(): Promise<boolean> {
  try {
    return (await LocalAuthentication.hasHardwareAsync()) && (await LocalAuthentication.isEnrolledAsync());
  } catch {
    return false;
  }
}

/** The saved login, or null when fingerprint sign-in is off. */
export async function loadSavedLogin(): Promise<SavedLogin | null> {
  try {
    const raw = await SecureStore.getItemAsync(KEY);
    if (!raw) return null;
    const value = JSON.parse(raw) as Partial<SavedLogin>;
    return typeof value.email === "string" && typeof value.password === "string" ? { email: value.email, password: value.password } : null;
  } catch {
    return null;
  }
}

export async function biometricEnabled(): Promise<boolean> {
  return (await loadSavedLogin()) !== null;
}

export async function saveLoginForBiometric(login: SavedLogin): Promise<void> {
  await SecureStore.setItemAsync(KEY, JSON.stringify(login));
}

export async function clearSavedLogin(): Promise<void> {
  await SecureStore.deleteItemAsync(KEY);
}

/** Shows the phone's own prompt. True only when the person proved who they are. */
export async function askBiometric(reason: string): Promise<boolean> {
  try {
    const result = await LocalAuthentication.authenticateAsync({ promptMessage: reason, cancelLabel: "Cancel" });
    return result.success;
  } catch {
    return false;
  }
}
