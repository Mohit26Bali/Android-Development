/**
 * facilityService.ts: the facility calls to the backend.
 *
 * Layer:   service
 * Uses:    api.ts (to send the request), config.ts (the backend address, to complete the photo address),
 *          models/facility.ts
 * Used by: useFacilities (the list), useFacility (one facility), useFacilityEditor and useFacilityPhoto (the photo address)
 * Why:     the backend gives the photo as a path ("/api/v1/facilities/3/photo"). Only this layer knows where the
 *          backend is, so it completes the address here and hands the rest of the app a ready-to-load photoUri.
 *          The photo needs no login token (the backend serves it publicly, because image views cannot send one).
 */
import { Facility, FacilityResponse } from "../models/facility";
import { request } from "./api";
import { getApiUrl } from "./config";

/** The full web address of a facility photo from the path the backend sends, or null when there is no photo. */
export function facilityPhotoUri(photoUrl: string | null): string | null {
  return photoUrl ? `${getApiUrl()}${photoUrl}` : null;
}

function toFacility(response: FacilityResponse): Facility {
  const { photoUrl, active: _active, ...rest } = response;
  return { ...rest, photoUri: facilityPhotoUri(photoUrl) };
}

/** GET /facilities: the active facilities, by name. */
export async function listFacilities(): Promise<Facility[]> {
  return (await request<FacilityResponse[]>("GET", "/facilities")).map(toFacility);
}

/** GET /facilities/{id}: one facility, with its rules. A switched-off or unknown one is a 404 ApiError. */
export async function getFacility(id: number): Promise<Facility> {
  return toFacility(await request<FacilityResponse>("GET", `/facilities/${id}`));
}
