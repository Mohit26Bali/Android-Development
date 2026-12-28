/**
 * useAdminCancel.ts: the administrator's way to cancel any booking.
 *
 * Layer:   hook
 * Uses:    hooks/useCancelReservation (busy, error and double-tap handling), services/adminService (cancelAsAdmin)
 * Used by: screens/AdminReservationsScreen
 * Why:     the member's cancel and the administrator's cancel behave the same on screen; only the backend call
 *          differs (the admin one has no cutoff and notifies the member). Screens may not call services, so this
 *          small hook hands the right call to the shared one.
 */
import { cancelAsAdmin } from "../services/adminService";
import { useCancelReservation } from "./useCancelReservation";

export function useAdminCancel(onCancelled: (succeeded: boolean) => void) {
  return useCancelReservation(onCancelled, cancelAsAdmin);
}
