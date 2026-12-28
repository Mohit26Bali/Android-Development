/**
 * useGallery.ts: a facility's pictures for the swipeable gallery.
 *
 * Layer:   hook
 * Uses:    useAsyncData, services/galleryService
 * Used by: FacilityDetailScreen
 * Why:     the gallery is a nicety: if it cannot load, the page still shows the main photo, so a failure is not shown as an error.
 */
import { getGallery } from "../services/galleryService";
import { useAsyncData } from "./useAsyncData";

export function useGallery(facilityId: number) {
  const { data, loading } = useAsyncData(() => getGallery(facilityId).catch(() => []), [facilityId]);
  return { photos: data ?? [], loading };
}
