/**
 * useReservation.ts: one of the member's own bookings, by its id.
 *
 * Layer:   hook
 * Uses:    hooks/useAsyncData, services/bookingService (the member's bookings)
 * Used by: screens/EditBookingScreen
 * Why:     the server has no "get one booking" call; a member's own list is short, so it is loaded and the one wanted is
 *          picked out. Someone else's booking is never in that list, so it simply is not found.
 */
import { listMyReservations } from "../services/bookingService";
import { useAsyncData } from "./useAsyncData";

export function useReservation(id: number) {
  const state = useAsyncData(async () => (await listMyReservations()).find((r) => r.id === id) ?? null, [id]);
  return { reservation: state.data, loading: state.loading, error: state.error, reload: state.reload };
}
