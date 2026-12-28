/**
 * facilities.ts: plain functions for showing and ordering facilities.
 *
 * Layer:   util (pure functions: no React, no network)
 * Uses:    models/facility, models/profile
 * Used by: useFacilities (to order the list), FacilityCard and the detail screen (to write the words)
 * Why:     the words ("Up to 4 people", "06:00 to 22:00") and the ordering rule live in one place and are
 *          unit tested. Times are shown in 24-hour form, chosen once for the whole app as the design system says.
 */
import { Facility, FacilityType } from "../models/facility";
import { UsageType } from "../models/profile";

/** "Court", "Room" or "Hall". */
export function facilityTypeLabel(type: FacilityType): string {
  return { COURT: "Court", ROOM: "Room", HALL: "Hall" }[type];
}

/** The plan drawing for a type, used when a facility has no photo. */
type Drawing = "court" | "meeting-room" | "hall";
const DRAWINGS: Record<FacilityType, Drawing> = { COURT: "court", ROOM: "meeting-room", HALL: "hall" };

export function illustrationFor(type: FacilityType): Drawing {
  return DRAWINGS[type];
}

/** "Up to 4 people", or "1 person". */
export function describeCapacity(capacity: number): string {
  return capacity === 1 ? "1 person" : `Up to ${capacity} people`;
}

/** "Up to 4 hours per booking", or "1 hour at a time". */
export function describeLongest(maxHours: number): string {
  return maxHours <= 1 ? "1 hour at a time" : `Up to ${maxHours} hours per booking`;
}

/** "06:00 to 22:00". */
export function describeHours(opening: string, closing: string): string {
  return `${opening} to ${closing}`;
}

// Which kinds of facility suit what a member said they will use VenueHub for.
const TYPES_FOR_INTEREST: Record<UsageType, readonly FacilityType[]> = {
  SPORTS_FITNESS: ["COURT"],
  MEETINGS: ["ROOM"],
  EVENTS_PARTIES: ["HALL"],
  CLASSES_WORKSHOPS: ["HALL", "ROOM"],
  STUDY_PRACTICE: ["ROOM"],
  OTHER: [],
};

export interface RankedFacility {
  facility: Facility;
  /** True when it matches one of the member's interests. Shown as "For you". */
  suggested: boolean;
  /** Average stars and number of reviews, or null when it has none. */
  rating: { average: number; count: number } | null;
}

/** The matching facilities first, then the rest, each group by name. With no interests, just by name. */
export function rankFacilities(facilities: Facility[], interests: UsageType[]): RankedFacility[] {
  const wanted = new Set(interests.flatMap((interest) => TYPES_FOR_INTEREST[interest]));
  return facilities
    .map((facility) => ({ facility, suggested: wanted.has(facility.type), rating: null }))
    .sort((a, b) => Number(b.suggested) - Number(a.suggested) || a.facility.name.localeCompare(b.facility.name));
}

export type SortKey = "recommended" | "priceLow" | "priceHigh" | "name";
export type TypeFilter = FacilityType | "ALL";

/** What search, filter and sort look at. Both the member's and the administrator's facility lists have these. */
export interface Searchable {
  name: string;
  type: FacilityType;
  location: string;
  description: string;
  pricePerHourPaise: number;
}

/** Search by name, place or description, narrow by type, then order. "recommended" keeps the order given. */
export function filterBy<T>(items: T[], view: (item: T) => Searchable, search: string, type: TypeFilter, sort: SortKey): T[] {
  const words = search.trim().toLowerCase().split(/\s+/).filter(Boolean);
  const kept = items.filter((item) => {
    const f = view(item);
    if (type !== "ALL" && f.type !== type) return false;
    const text = `${f.name} ${f.location} ${f.description}`.toLowerCase();
    return words.every((w) => text.includes(w));
  });
  if (sort === "recommended") return kept;
  const by = {
    priceLow: (a: T, b: T) => view(a).pricePerHourPaise - view(b).pricePerHourPaise,
    priceHigh: (a: T, b: T) => view(b).pricePerHourPaise - view(a).pricePerHourPaise,
    name: (a: T, b: T) => view(a).name.localeCompare(view(b).name),
  }[sort];
  return [...kept].sort(by);
}

export function filterFacilities(items: RankedFacility[], search: string, type: TypeFilter, sort: SortKey): RankedFacility[] {
  return filterBy(items, (x) => x.facility, search, type, sort);
}
