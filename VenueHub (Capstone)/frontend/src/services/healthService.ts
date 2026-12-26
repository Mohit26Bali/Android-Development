/**
 * healthService.ts: asks the backend whether it is reachable.
 *
 * Layer:   service
 * Uses:    api.ts, models/health.ts
 * Used by: useServerStatus.ts, which shows a banner on the sign-in screen when the server cannot be reached
 * Why:     "Cannot reach the server" is the most common problem on demo day (wrong Wi-Fi, backend not
 *          started). Checking early tells the person before they type anything.
 */
import { Health } from "../models/health";
import { request } from "./api";

/** GET /api/v1/health (public, no token needed). Throws an ApiError when the server cannot be reached. */
export function checkHealth(): Promise<Health> {
  return request<Health>("GET", "/health", undefined, 6000);
}
