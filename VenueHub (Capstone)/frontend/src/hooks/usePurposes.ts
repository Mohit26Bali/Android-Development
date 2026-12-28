/**
 * usePurposes.ts: what a booking at this facility can be for ("Wedding or large event", "Team meeting"...).
 *
 * Layer:   hook
 * Uses:    hooks/useAsyncData, services/bookingService (getPurposes)
 * Used by: screens/BookingSection
 * Why:     each purpose has its own longest booking, so the confirm sheet needs the list before it can offer hours.
 *          If the list cannot be loaded the sheet simply has no purpose question (the server then applies the
 *          facility's own limit), so a failure here never stops someone from booking.
 */
import { getPurposes } from "../services/bookingService";
import { useAsyncData } from "./useAsyncData";

export function usePurposes(facilityId: number) {
  const state = useAsyncData(() => getPurposes(facilityId), [facilityId]);
  return { purposes: state.data ?? [] };
}
