/**
 * useAdminFacilities.ts: every facility for the administrator, including the switched-off ones.
 *
 * Layer:   hook
 * Uses:    hooks/useAsyncData, services/adminService, expo-router (useFocusEffect)
 * Used by: screens/AdminFacilitiesScreen
 * Why:     members see only active facilities; the administrator must also see the ones that are switched off, to
 *          switch them back on. The list quietly reloads when the tab is shown again, so a facility just saved on the
 *          edit screen is already updated when the person comes back.
 */
import { useFocusEffect } from "expo-router";
import { useCallback, useRef } from "react";

import { listAdminFacilities } from "../services/adminService";
import { useAsyncData } from "./useAsyncData";

export function useAdminFacilities() {
  const state = useAsyncData(listAdminFacilities, []);
  const firstFocus = useRef(true);
  const { refresh } = state;
  useFocusEffect(
    useCallback(() => {
      if (firstFocus.current) firstFocus.current = false;
      else void refresh();
    }, [refresh]),
  );
  return { ...state, facilities: state.data ?? [] };
}
