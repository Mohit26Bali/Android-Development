/**
 * useCancelReservation.ts: cancels one booking and reports the result.
 *
 * Layer:   hook
 * Uses:    services/bookingService, services/ApiError
 * Used by: screens/MyBookingsScreen (the member's own cancel), screens/AdminReservationsScreen (passes cancelAsAdmin)
 * Why:     the screen asks "Are you sure?" first (cancelling is destructive), then calls `cancel`. While one is being
 *          cancelled its id is in `busyId`, so its button shows a spinner and a second tap does nothing. A refusal
 *          (for example "Cancellation closed 2 hours before the slot.") is kept in `error` for the screen to show.
 */
import { useRef, useState } from "react";

import { Reservation } from "../models/booking";
import { cancelReservation } from "../services/bookingService";
import { errorMessage } from "../services/ApiError";

// `cancelFn` is the member's cancel by default; the administrator's screen passes the admin one.
// `onCancelled(succeeded)` is called after every attempt: with true when the booking was cancelled, false when it was refused
// (the list may still be out of date, so list screens reload either way; the Change booking screen only closes on true).
export function useCancelReservation(onCancelled: (succeeded: boolean) => void, cancelFn: (id: number) => Promise<Reservation> = cancelReservation) {
  const [busyId, setBusyId] = useState<number | null>(null);
  const [error, setError] = useState<string | null>(null);
  const busy = useRef(false);

  async function cancel(id: number) {
    if (busy.current) return;
    busy.current = true;
    setBusyId(id);
    setError(null);
    try {
      await cancelFn(id);
      onCancelled(true);
    } catch (e) {
      setError(errorMessage(e));
      onCancelled(false); // the list may be out of date (for example already cancelled), so reload it either way
    } finally {
      busy.current = false;
      setBusyId(null);
    }
  }

  return { busyId, error, clearError: () => setError(null), cancel };
}
