import type { PathPoint } from "../models/map";

/** The place on the road at this many metres: [latitude, longitude]. */
export function pointAt(path: PathPoint[], metres: number): [number, number] {
  for (let i = 1; i < path.length; i++) {
    const [aLat, aLng, a] = path[i - 1]!;
    const [bLat, bLng, b] = path[i]!;
    if (metres <= b) {
      const share = b > a ? Math.max(0, (metres - a) / (b - a)) : 1;
      return [aLat + (bLat - aLat) * share, aLng + (bLng - aLng) * share];
    }
  }
  const last = path[path.length - 1]!;
  return [last[0], last[1]];
}

/** The stretch of road between two distances. */
export function pathBetween(path: PathPoint[], from: number, to: number): [number, number][] {
  const inside = path.filter((p) => p[2] > from && p[2] < to).map((p): [number, number] => [p[0], p[1]]);
  return [pointAt(path, from), ...inside, pointAt(path, to)];
}
