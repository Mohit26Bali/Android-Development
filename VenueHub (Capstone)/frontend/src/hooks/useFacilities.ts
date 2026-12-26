/**
 * useFacilities.ts: the facility list for the home screen, ordered for this member.
 *
 * Layer:   hook
 * Uses:    hooks/useAsyncData (the loading, error and refresh states), services/facilityService (the list),
 *          services/profileService (the member's interests), utils/facilities (the ordering)
 * Used by: screens/FacilitiesScreen
 * Why:     facilities that match what the member said they will use VenueHub for are shown first and marked
 *          "For you". If the profile cannot be read, the list is still shown, just by name: ordering is a
 *          nicety and must never stop the list from appearing.
 */
import { UsageType } from "../models/profile";
import { listFacilities } from "../services/facilityService";
import { getProfile } from "../services/profileService";
import { RankedFacility, rankFacilities } from "../utils/facilities";
import { useAsyncData } from "./useAsyncData";

async function loadRanked(): Promise<RankedFacility[]> {
  const [facilities, interests] = await Promise.all([
    listFacilities(),
    getProfile().then((profile) => profile.interests, (): UsageType[] => []),
  ]);
  return rankFacilities(facilities, interests);
}

export function useFacilities() {
  return useAsyncData(loadRanked, []);
}
