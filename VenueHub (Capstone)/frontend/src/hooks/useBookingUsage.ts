/**
 * useBookingUsage.ts: how much of the weekly, monthly and yearly booking allowance the member has used.
 *
 * Layer:   hook
 * Uses:    hooks/useAsyncData, services/bookingService (getUsage)
 * Used by: screens/MyBookingsScreen
 * Why:     the backend enforces the limits and says so when a booking is refused; this lets people SEE them before
 *          they hit one. It is a nicety, so a failure to load it simply hides the card instead of showing an error.
 *          The screen calls `refresh` after a cancellation, because that frees allowance.
 */
import { useFocusEffect } from "expo-router";
import { useCallback, useRef } from "react";

import { getUsage } from "../services/bookingService";
import { useAsyncData } from "./useAsyncData";

export function useBookingUsage() {
  const state = useAsyncData(getUsage, []);
  const firstFocus = useRef(true);
  const { refresh } = state;

  // Quietly reload whenever the tab is shown again (a booking made elsewhere changes the count).
  useFocusEffect(
    useCallback(() => {
      if (firstFocus.current) firstFocus.current = false;
      else void refresh();
    }, [refresh]),
  );

  return { limits: state.data ?? [], refresh };
}
