/**
 * useSettings.ts: the booking rules from the server (cancellation cutoff and so on).
 *
 * Layer:   hook
 * Uses:    hooks/useAsyncData, services/settingsService
 * Used by: screens/BookingSection (passes the cutoff to the confirm sheet)
 * Why:     if the rules cannot be loaded, `data` stays null and the screens simply leave that line out: booking
 *          still works, because the backend enforces the rules either way.
 */
import { getSettings } from "../services/settingsService";
import { useAsyncData } from "./useAsyncData";

export function useSettings() {
  return useAsyncData(getSettings, []);
}
