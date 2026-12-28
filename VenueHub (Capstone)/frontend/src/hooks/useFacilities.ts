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
import { getRatings } from "../services/reviewService";
import { getProfile } from "../services/profileService";
import { RankedFacility, rankFacilities } from "../utils/facilities";
import { useAsyncData } from "./useAsyncData";

async function loadRanked(): Promise<RankedFacility[]> {
  const [facilities, interests, ratings] = await Promise.all([
    listFacilities(),
    getProfile().then((profile) => profile.interests, (): UsageType[] => []),
    getRatings().catch(() => []), // the stars are a nicety: the list must appear even if they fail
  ]);
  return rankFacilities(facilities, interests).map((item) => {
    const found = ratings.find((r) => r.facilityId === item.facility.id);
    return { ...item, rating: found ? { average: found.average, count: found.count } : null };
  });
}

export function useFacilities() {
  return useAsyncData(loadRanked, []);
}
