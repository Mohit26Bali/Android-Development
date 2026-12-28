/**
 * useMyActivity.ts: a member's own numbers for the Account screen.
 *
 * Layer:   hook
 * Uses:    useAsyncData, services/analyticsService
 * Used by: ActivityCard
 * Why:     it is a nicety, so a failure is simply "no card", not an error message. Administrators have no member activity.
 */
import { getMyActivity } from "../services/analyticsService";
import { useAsyncData } from "./useAsyncData";

export function useMyActivity(enabled: boolean) {
  const { data, loading } = useAsyncData(() => (enabled ? getMyActivity().catch(() => null) : Promise.resolve(null)), [enabled]);
  return { activity: data, loading };
}
