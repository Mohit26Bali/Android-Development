import type { Arrival, Vehicle } from "../../models/live";
import type { Colors } from "../../theme/tokens";
import { duration } from "../../utils/time";

export interface ArrivalWords {
  value: string;
  unit: string;
}

/**
 * How an arrival is written. Minutes are only used when something is known about the bus.
 * A timetable time stays a clock time, so it can never be mistaken for a live one.
 */
export function arrivalWords(a: Arrival): ArrivalWords {
  const { minMinutes: min, maxMinutes: max } = a;
  if (a.confidence === "SCHEDULED" || min === null || max === null) {
    return a.plannedTime ? { value: a.plannedTime, unit: "" } : { value: "No bus", unit: "" };
  }
  if (a.confidence === "ESTIMATED") return min === 0 ? { value: "About now", unit: "" } : { value: `~${min}`, unit: "min" };
  if (max === 0) return { value: "Now", unit: "" };
  if (min === max) return { value: String(min), unit: "min" };
  return min === 0 ? { value: `0–${max}`, unit: "min" } : { value: `${min}–${max}`, unit: "min" };
}

/** The same thing for a screen reader. */
export function arrivalSpoken(a: Arrival): string {
  const { minMinutes: min, maxMinutes: max } = a;
  if (a.confidence === "SCHEDULED" || min === null || max === null) {
    return a.plannedTime ? `planned for ${a.plannedTime}, timetable only` : "no bus planned";
  }
  if (a.confidence === "ESTIMATED") return min === 0 ? "about now, estimated" : `about ${min} minutes, estimated`;
  if (a.confidence === "AGEING") return `${min} to ${max} minutes, the bus was not seen for a while`;
  return max === 0 ? "arriving now, live" : `${min} minutes, live`;
}

export const confidenceLabel = { LIVE: "Live", AGEING: "Less sure", ESTIMATED: "Estimated", SCHEDULED: "Timetable" } as const;

export const confidenceTone: Record<Arrival["confidence"], keyof Colors> = {
  LIVE: "live",
  AGEING: "ageing",
  ESTIMATED: "muted",
  SCHEDULED: "muted",
};

/** One sentence that says why the number can, or cannot, be trusted. */
export function whySentence(a: Arrival, vehicle: Vehicle | null): string {
  switch (a.confidence) {
    case "LIVE":
      return `Live. The bus is being tracked now${lateness(vehicle)}.`;
    case "AGEING":
      return `The bus was last seen ${duration(vehicle?.secondsSinceSeen ?? 0)} ago, so this is a range.`;
    case "ESTIMATED":
      return vehicle?.confidence === "ESTIMATED"
        ? `The bus has not been seen for ${duration(vehicle.secondsSinceSeen)}. This is our best guess.`
        : "Riders reported a delay. This is the timetable plus that delay.";
    case "SCHEDULED":
      return a.plannedTime ? "Timetable only. We cannot see this bus." : "No departures are planned.";
  }
}

export function lateness(vehicle: Vehicle | null): string {
  if (!vehicle || vehicle.lateMinutes === 0) return vehicle ? ", on time" : "";
  const minutes = Math.abs(vehicle.lateMinutes);
  return `, ${minutes} min ${vehicle.lateMinutes > 0 ? "late" : "early"}`;
}
