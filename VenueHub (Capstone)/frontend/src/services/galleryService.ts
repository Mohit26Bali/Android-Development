/**
 * galleryService.ts: the facility gallery calls.
 *
 * Layer:   service
 * Uses:    api.ts, config.ts (to make full picture addresses), models/facility.ts, utils/photoUpload (the PhotoPart type)
 * Used by: useGallery (members), useGalleryEditor (administrators)
 * Why:     the main photo and up to 8 extra pictures come as one ordered list. The pictures themselves are public (an image
 *          view cannot send the login token); adding and deleting are administrator-only on the server.
 */
import { GalleryPhoto } from "../models/facility";
import { PhotoPart } from "../utils/photoUpload";
import { request } from "./api";
import { getApiUrl, UPLOAD_TIMEOUT_MS } from "./config";

interface GalleryResponse {
  id: number | null;
  url: string;
  cover: boolean;
}

function toPhoto(r: GalleryResponse): GalleryPhoto {
  return { id: r.id, uri: `${getApiUrl()}${r.url}`, cover: r.cover };
}

/** GET /facilities/{id}/gallery: the main photo first, then the extras. */
export async function getGallery(facilityId: number): Promise<GalleryPhoto[]> {
  return (await request<GalleryResponse[]>("GET", `/facilities/${facilityId}/gallery`)).map(toPhoto);
}

/** POST /admin/facilities/{id}/gallery: one more picture as raw bytes (at most 8 extras). */
export async function addGalleryPhoto(facilityId: number, photo: PhotoPart): Promise<GalleryPhoto> {
  return toPhoto(await request<GalleryResponse>("POST", `/admin/facilities/${facilityId}/gallery`, photo.bytes, UPLOAD_TIMEOUT_MS, photo.type));
}

export async function deleteGalleryPhoto(facilityId: number, photoId: number): Promise<void> {
  await request<null>("DELETE", `/admin/facilities/${facilityId}/gallery/${photoId}`);
}
