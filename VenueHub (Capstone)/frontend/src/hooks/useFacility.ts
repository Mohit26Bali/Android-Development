/**
 * useFacility.ts: one facility, for its detail screen.
 *
 * Layer:   hook
 * Uses:    hooks/useAsyncData, services/facilityService
 * Used by: screens/FacilityDetailScreen
 * Why:     the screen only draws; this loads the facility by id and reloads when the id changes.
 */
import { getFacility } from "../services/facilityService";
import { useAsyncData } from "./useAsyncData";

export function useFacility(id: number) {
  return useAsyncData(() => getFacility(id), [id]);
}
