/**
 * useAdminPurposes.ts: every booking purpose for the administrator, including the switched-off ones.
 *
 * Layer:   hook
 * Uses:    hooks/useAsyncData, services/adminService, expo-router (useFocusEffect)
 * Used by: screens/AdminPurposesScreen
 * Why:     same idea as the facility list: reload when the screen is shown again, so a purpose just saved is current.
 */
import { useFocusEffect } from "expo-router";
import { useCallback, useRef } from "react";

import { listAdminPurposes } from "../services/adminService";
import { useAsyncData } from "./useAsyncData";

export function useAdminPurposes() {
  const state = useAsyncData(listAdminPurposes, []);
  const firstFocus = useRef(true);
  const { refresh } = state;
  useFocusEffect(
    useCallback(() => {
      if (firstFocus.current) firstFocus.current = false;
      else void refresh();
    }, [refresh]),
  );
  return { ...state, purposes: state.data ?? [] };
}
