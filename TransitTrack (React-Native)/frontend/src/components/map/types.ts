import type { LiveBuses, NetworkMapData } from "../../models/map";
import { FAR_AWAY, nearestStops, type Place } from "../../utils/nearby";

export interface NetworkMapProps {
  data: NetworkMapData;
  buses: LiveBuses[];
  /** Only this route in full colour; the others step back. */
  routeId: number | undefined;
  stopId: number | undefined;
  onStop: (id: number | undefined) => void;
  /** Where the rider is, once they asked for it. */
  me: Place | undefined;
}

/** The part of the world that contains these places, with a margin. */
export function regionOf(places: [number, number][]) {
  const lat = places.map((p) => p[0]);
  const lng = places.map((p) => p[1]);
  const [south, north, west, east] = [Math.min(...lat), Math.max(...lat), Math.min(...lng), Math.max(...lng)];
  return {
    latitude: (south + north) / 2,
    longitude: (west + east) / 2,
    latitudeDelta: Math.max(0.01, (north - south) * 1.5),
    longitudeDelta: Math.max(0.01, (east - west) * 1.3),
  };
}

/** The rider and the nearest stops, or nothing if the network is in another part of the world. */
export function placesAround(data: NetworkMapData, me: Place): Place[] | undefined {
  const near = nearestStops(data.stops, me).slice(0, 3);
  if (!near[0] || near[0].metres > FAR_AWAY) return undefined;
  return [me, ...near.map(({ stop }): Place => [stop.latitude, stop.longitude])];
}
