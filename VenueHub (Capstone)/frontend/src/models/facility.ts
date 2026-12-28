/**
 * facility.ts: the shapes of a facility (types only, no code).
 *
 * Layer:   model
 * Used by: facilityService (turns the backend's answer into a Facility), the facility hooks, utils/facilities and
 *          the facility components and screens
 * Why:     FacilityResponse is exactly what the backend sends (backend: FacilityResponse record). Facility is what the
 *          rest of the app uses: the same, except the photo is a full web address the phone can load, because only
 *          the service layer knows where the backend is.
 */

/** The three kinds of facility. The app draws a plan illustration for each when there is no photo. */
export type FacilityType = "COURT" | "ROOM" | "HALL";

/** The backend's answer for one facility. */
export interface FacilityResponse {
  id: number;
  name: string;
  type: FacilityType;
  description: string;
  location: string;
  capacity: number;
  /** The longest single booking in hours (a hall may allow more than a court). */
  maxHours: number;
  /** The price of ONE hour in whole paise (0 = free). A booking costs hours times this. */
  pricePerHourPaise: number;
  rules: string;
  /** "06:00" (24-hour, in the business timezone). */
  openingTime: string;
  closingTime: string;
  /** A path such as "/api/v1/facilities/3/photo", or null when no photo has been added. */
  photoUrl: string | null;
  active: boolean;
}

/** A facility as the app uses it. */
export interface Facility {
  id: number;
  name: string;
  type: FacilityType;
  description: string;
  location: string;
  capacity: number;
  maxHours: number;
  pricePerHourPaise: number;
  rules: string;
  openingTime: string;
  closingTime: string;
  /** The full address of the photo, or null (then the illustration for the type is shown). */
  photoUri: string | null;
}

/** One picture in a facility's gallery. The main photo comes first with cover true; extras have an id the administrator can delete. */
export interface GalleryPhoto {
  id: number | null;
  /** The full address of the picture. */
  uri: string;
  cover: boolean;
}
