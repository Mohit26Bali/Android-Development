/**
 * analyticsService.ts: the dashboard and activity calls.
 *
 * Layer:   service
 * Uses:    api.ts, models/analytics.ts
 * Used by: useDashboard (administrator), useMyActivity (member)
 * Why:     the server counts and adds up; the app only draws. The server decides which days count (India time), so the
 *          dashboard and the booking lists always agree.
 */
import { Activity, Dashboard } from "../models/analytics";
import { request } from "./api";

export function getDashboard(days: number): Promise<Dashboard> {
  return request<Dashboard>("GET", `/admin/analytics?days=${days}`);
}

export function getMyActivity(): Promise<Activity> {
  return request<Activity>("GET", "/reservations/me/stats");
}
