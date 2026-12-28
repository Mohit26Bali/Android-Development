/**
 * useProfile.ts: the signed-in person's own details, for the Account screen.
 *
 * Layer:   hook
 * Uses:    hooks/useAsyncData, services/profileService
 * Used by: screens/AccountScreen
 * Why:     it reloads whenever the Account tab is shown again, so details just changed on the Edit profile screen are
 *          already up to date on the way back. Also:     loaded fresh each time the screen opens, so a change made elsewhere (a new phone number) shows up.
 */
import { useFocusEffect } from "expo-router";
import { useCallback, useRef } from "react";

import { getProfile } from "../services/profileService";
import { useAsyncData } from "./useAsyncData";

export function useProfile() {
  const state = useAsyncData(getProfile, []);
  const firstFocus = useRef(true);
  const { refresh } = state;
  useFocusEffect(
    useCallback(() => {
      if (firstFocus.current) firstFocus.current = false;
      else void refresh();
    }, [refresh]),
  );
  return state;
}
