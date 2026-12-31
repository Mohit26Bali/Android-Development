/**
 * config.ts: where the backend is and how long to wait for it.
 *
 * Layer:   service (settings)
 * Uses:    expo-constants (the host that serves the app on a development build), utils/apiUrl
 * Used by: api.ts and the services that build picture addresses (getApiUrl), serverAddress (apply and read)
 * Why:     the address is no longer a constant that must be right when the app is built. It is worked out when the app starts
 *          (see utils/apiUrl for the order) and can be changed from the sign-in screen. Everything asks `getApiUrl()` at the
 *          moment it needs it, so a change takes effect at once. Only names that start with EXPO_PUBLIC_ are visible inside
 *          the app, so nothing secret belongs in them.
 */
import Constants from "expo-constants";

import { ApiUrlSource, hostOf, resolveApiUrl } from "../utils/apiUrl";

const devHost = __DEV__ ? hostOf(Constants.expoConfig?.hostUri) : null;
const fromEnv = process.env.EXPO_PUBLIC_API_URL;
let current = resolveApiUrl({ saved: null, devHost, env: fromEnv });

/** The backend address, without a trailing slash. */
export function getApiUrl(): string {
  return current.url;
}

/** Where the current address came from (saved, dev-server, build or default). */
export function getApiUrlSource(): ApiUrlSource {
  return current.source;
}

/** Uses the address the person saved (or null to go back to automatic). */
export function applySavedAddress(saved: string | null): void {
  current = resolveApiUrl({ saved, devHost, env: fromEnv });
}

/** Every endpoint starts with this (the backend's version prefix). */
export const API_PREFIX = "/api/v1";

/** How long to wait for an answer before giving up, in milliseconds. */
export const REQUEST_TIMEOUT_MS = 15000;

/** Show the demo accounts on the sign-in screen? Off unless explicitly switched on. */
export const SHOW_DEMO_LOGINS: boolean = process.env.EXPO_PUBLIC_SHOW_DEMO_LOGINS === "true";

// A photo upload may take a while on a slow connection, so it gets longer than an ordinary call.
export const UPLOAD_TIMEOUT_MS = 45000;
