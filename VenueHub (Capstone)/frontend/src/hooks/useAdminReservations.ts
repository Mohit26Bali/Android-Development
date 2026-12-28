/**
 * useAdminReservations.ts: every member's bookings, filtered by status, for the administrator.
 *
 * Layer:   hook
 * Uses:    hooks/useAsyncData, services/adminService, expo-router (useFocusEffect)
 * Used by: screens/AdminReservationsScreen
 * Why:     the administrator picks All, Confirmed or Cancelled and the list loads again. The first 50 bookings are
 *          fetched (newest slot first) and `totalItems` says how many exist, so the screen can be honest when there
 *          are more than it shows. Like My bookings, the list quietly refreshes whenever the tab is shown again.
 */
import { useFocusEffect } from "expo-router";
import { useCallback, useRef, useState } from "react";

import { StatusFilter } from "../models/admin";
import { listAllReservations } from "../services/adminService";
import { useAsyncData } from "./useAsyncData";

export function useAdminReservations() {
  const [filter, setFilter] = useState<StatusFilter>("ALL");
  const state = useAsyncData(() => listAllReservations(filter), [filter]);
  const firstFocus = useRef(true);
  const { refresh } = state;

  useFocusEffect(
    useCallback(() => {
      if (firstFocus.current) firstFocus.current = false;
      else void refresh();
    }, [refresh]),
  );

  return { ...state, filter, setFilter, items: state.data?.items ?? [], totalItems: state.data?.totalItems ?? 0 };
}
