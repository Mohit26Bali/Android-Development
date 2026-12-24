import type { Arrival } from "../models/live";
import type { RouteStop } from "../models/route";

const DAY = 24 * 60;

/** "20:40" plus minutes, as minutes since midnight. Past midnight it starts again at 0. */
function passing(departure: string, minutesFromStart: number): number {
  const [h = 0, m = 0] = departure.split(":").map(Number);
  return (h * 60 + m + minutesFromStart) % DAY;
}

/** The next planned time at a stop, worked out on the phone so it is right even hours after the last connection. */
export function nextPlanned(departures: string[], minutesFromStart: number, now: number): string | null {
  const date = new Date(now);
  const current = date.getHours() * 60 + date.getMinutes();
  let best: number | null = null;
  let bestWait = Infinity;
  for (const departure of departures) {
    const time = passing(departure, minutesFromStart);
    const wait = (time - current + DAY) % DAY;
    if (wait < bestWait) {
      best = time;
      bestWait = wait;
    }
  }
  if (best === null) return null;
  return `${String(Math.floor(best / 60)).padStart(2, "0")}:${String(best % 60).padStart(2, "0")}`;
}

export function plannedArrivals(stops: RouteStop[], departures: string[], now: number): Arrival[] {
  return stops.map((stop) => ({
    stopId: stop.stopId,
    sequenceNumber: stop.sequenceNumber,
    plannedTime: nextPlanned(departures, stop.minutesFromStart, now),
    confidence: "SCHEDULED",
    minMinutes: null,
    maxMinutes: null,
  }));
}
