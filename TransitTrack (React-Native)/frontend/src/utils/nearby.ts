import type { MapStop, NetworkMapData } from "../models/map";

export type Place = [latitude: number, longitude: number];

export interface NearStop {
  stop: MapStop;
  metres: number;
}

/** Further away than this, the network is simply not where the rider is. */
export const FAR_AWAY = 30_000;

/** Straight line between two places, in metres. */
export function metresBetween([aLat, aLng]: Place, [bLat, bLng]: Place) {
  const rad = Math.PI / 180;
  const h = Math.sin(((bLat - aLat) * rad) / 2) ** 2 + Math.cos(aLat * rad) * Math.cos(bLat * rad) * Math.sin(((bLng - aLng) * rad) / 2) ** 2;
  return 12_742_000 * Math.asin(Math.sqrt(h));
}

export const nearestStops = (stops: MapStop[], me: Place): NearStop[] =>
  stops.map((stop) => ({ stop, metres: metresBetween(me, [stop.latitude, stop.longitude]) })).sort((a, b) => a.metres - b.metres);

/** Routes you can get on at this stop: not the ones that end there. */
export function boardingRoutes(data: NetworkMapData, stop: MapStop) {
  return data.routes.filter((r) => {
    const end = r.path[r.path.length - 1];
    return stop.routeIds.includes(r.id) && end !== undefined && metresBetween([end[0], end[1]], [stop.latitude, stop.longitude]) > 50;
  });
}

/** "350 m", "1.2 km", "412 km" */
export function distanceText(metres: number) {
  if (metres < 1000) return `${Math.max(10, Math.round(metres / 10) * 10)} m`;
  return metres < 10_000 ? `${(metres / 1000).toFixed(1)} km` : `${Math.round(metres / 1000)} km`;
}
