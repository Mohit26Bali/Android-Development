/**
 * useMyReservations.ts: the member's bookings, split into upcoming and earlier.
 *
 * Layer:   hook
 * Uses:    hooks/useAsyncData, services/bookingService, utils/bookings (the grouping), expo-router (useFocusEffect)
 * Used by: screens/MyBookingsScreen
 * Why:     the list is loaded when the screen first opens, and quietly refreshed every time the tab is shown again,
 *          so a booking made on another screen appears without pulling down. The first focus is skipped because the
 *          first load has just run. It also reloads when the APP comes back to the front: after paying in the phone's
 *          browser the server has confirmed the booking, and this is how the list finds out. `hasPending` tells the
 *          screen whether any booking is waiting for payment (so a countdown is needed).
 */
import { useFocusEffect } from "expo-router";
import { useCallback, useEffect, useMemo, useRef } from "react";
import { AppState } from "react-native";

import { listMyReservations } from "../services/bookingService";
import { groupReservations } from "../utils/bookings";
import { useAsyncData } from "./useAsyncData";

export function useMyReservations() {
  const state = useAsyncData(listMyReservations, []);
  const firstFocus = useRef(true);
  const { refresh } = state;

  useFocusEffect(
    useCallback(() => {
      if (firstFocus.current) firstFocus.current = false;
      else void refresh();
    }, [refresh]),
  );

  // Back from the browser (or any other app): the server may have confirmed a payment meanwhile.
  useEffect(() => {
    const subscription = AppState.addEventListener("change", (next) => {
      if (next === "active") void refresh();
    });
    return () => subscription.remove();
  }, [refresh]);

  const groups = useMemo(() => groupReservations(state.data ?? [], Date.now()), [state.data]);
  const hasPending = (state.data ?? []).some((r) => r.status === "PENDING_PAYMENT");
  return { ...state, upcoming: groups.upcoming, earlier: groups.earlier, total: (state.data ?? []).length, hasPending };
}
