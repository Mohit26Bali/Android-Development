/**
 * settingsService.ts: asks the backend for the booking rules.
 *
 * Layer:   service
 * Uses:    api.ts, models/settings.ts
 * Used by: useSettings
 * Why:     so the screens can say "free cancellation until 08:00" using the server's real cutoff.
 */
import { Settings } from "../models/settings";
import { request } from "./api";

/** GET /settings. */
export function getSettings(): Promise<Settings> {
  return request<Settings>("GET", "/settings");
}
