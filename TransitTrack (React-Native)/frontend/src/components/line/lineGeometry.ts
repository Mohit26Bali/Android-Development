import type { Vehicle } from "../../models/live";

export interface LinePoint {
  stopId: number;
  metresFromStart: number;
}

/**
 * Stops are drawn at equal distances. This turns metres along the route into a place on that drawing,
 * where the first stop is at `start` and each next one `step` further.
 */
export function placeAt(metres: number, stops: LinePoint[], start: number, step: number): number {
  for (let i = 1; i < stops.length; i++) {
    const from = stops[i - 1]!.metresFromStart;
    const to = stops[i]!.metresFromStart;
    if (metres <= to) {
      const share = to > from ? Math.max(0, (metres - from) / (to - from)) : 1;
      return start + (i - 1 + share) * step;
    }
  }
  return start + (stops.length - 1) * step;
}

/** The bus that will get to this stop next: the furthest one that has not passed it. */
export function busFor(vehicles: Vehicle[], stopMetres: number): Vehicle | null {
  return vehicles.filter((v) => v.metres <= stopMetres).reduce<Vehicle | null>((best, v) => (best && best.metres > v.metres ? best : v), null);
}

/** How many stops the bus still has to make to get to yours, yours included. Null if it has passed. */
export function stopsAway(vehicle: Vehicle | null, stops: LinePoint[], myStopId: number): number | null {
  const mine = stops.find((x) => x.stopId === myStopId);
  if (!vehicle || !mine || mine.metresFromStart < vehicle.reachMetres) return null;
  return stops.filter((x) => x.metresFromStart >= vehicle.reachMetres && x.metresFromStart <= mine.metresFromStart).length;
}
