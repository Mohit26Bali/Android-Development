import type { Crowd, CrowdLevel } from "../../models/live";

export const crowdLabel: Record<CrowdLevel, string> = { SEATS: "Seats free", STANDING: "Standing room", FULL: "Full" };
export const crowdPeople: Record<CrowdLevel, number> = { SEATS: 1, STANDING: 2, FULL: 3 };
export const CROWD_LEVELS: CrowdLevel[] = ["SEATS", "STANDING", "FULL"];

export function crowdSource({ riders, minutesAgo }: Crowd): string {
  return `${riders === 1 ? "1 rider" : `${riders} riders`}, ${minutesAgo === 0 ? "just now" : `${minutesAgo} min ago`}`;
}
