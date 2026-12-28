/**
 * useDashboard.ts: the administrator's dashboard for a chosen number of days.
 *
 * Layer:   hook
 * Uses:    useAsyncData, services/analyticsService
 * Used by: AdminDashboardScreen
 * Why:     changing the range loads it again (the skeleton shows); pull-to-refresh keeps the old numbers on screen meanwhile.
 *          It also refreshes when the tab is shown again, so a booking made a moment ago is counted.
 */
import { useFocusEffect } from "expo-router";
import { useCallback, useRef, useState } from "react";

import { getDashboard } from "../services/analyticsService";
import { useAsyncData } from "./useAsyncData";

export function useDashboard() {
  const [days, setDays] = useState(14);
  const state = useAsyncData(() => getDashboard(days), [days]);
  const first = useRef(true);
  const { refresh } = state;
  useFocusEffect(
    useCallback(() => {
      if (first.current) first.current = false;
      else void refresh();
    }, [refresh]),
  );
  return { ...state, days, setDays };
}
