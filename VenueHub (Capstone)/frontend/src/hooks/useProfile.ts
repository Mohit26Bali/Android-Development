/**
 * useProfile.ts: the signed-in person's own details, for the Account screen.
 *
 * Layer:   hook
 * Uses:    hooks/useAsyncData, services/profileService
 * Used by: screens/AccountScreen
 * Why:     loaded fresh each time the screen opens, so a change made elsewhere (a new phone number) shows up.
 */
import { getProfile } from "../services/profileService";
import { useAsyncData } from "./useAsyncData";

export function useProfile() {
  return useAsyncData(getProfile, []);
}
