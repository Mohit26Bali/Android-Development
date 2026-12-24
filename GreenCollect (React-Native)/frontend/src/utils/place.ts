import { Linking } from "react-native";

import type { Place } from "../models/live";
import type { Pickup } from "../models/pickup";

/** "350 m", "1.2 km", "14 km" */
export function distanceText(metres: number) {
  if (metres < 1000) return `${Math.max(10, Math.round(metres / 10) * 10)} m`;
  return metres < 10_000 ? `${(metres / 1000).toFixed(1)} km` : `${Math.round(metres / 1000)} km`;
}

/** The part of the world that contains these places, with a margin. */
export function regionOf(places: Place[]) {
  const lat = places.map((p) => p.latitude);
  const lng = places.map((p) => p.longitude);
  const [south, north, west, east] = [Math.min(...lat), Math.max(...lat), Math.min(...lng), Math.max(...lng)];
  return {
    latitude: (south + north) / 2,
    longitude: (west + east) / 2,
    latitudeDelta: Math.max(0.008, (north - south) * 1.6),
    longitudeDelta: Math.max(0.008, (east - west) * 1.6),
  };
}

/** Opens the phone's map app with the way to this pickup. */
export function openDirections(p: Pickup) {
  const place = p.details?.place;
  const to = place ? `${place.latitude},${place.longitude}` : `${p.details?.address}, ${p.area}`;
  void Linking.openURL(`https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(to)}`).catch(() => {});
}

export interface StopGroup {
  key: string;
  place: Place;
  /** "3", or "2-4" for neighbours at one address */
  label: string;
  stops: Pickup[];
}

/** Homes of one society share a place, so they share a pin. Numbers follow the order of the round. */
export function groupStops(stops: Pickup[]): StopGroup[] {
  const groups = new Map<string, { place: Place; numbers: number[]; stops: Pickup[] }>();
  stops.forEach((p, i) => {
    const place = p.details?.place;
    if (!place) return;
    const key = `${place.latitude.toFixed(4)},${place.longitude.toFixed(4)}`;
    const group = groups.get(key) ?? { place, numbers: [], stops: [] };
    group.numbers.push(i + 1);
    group.stops.push(p);
    groups.set(key, group);
  });
  return [...groups].map(([key, { place, numbers, stops: at }]) => {
    const [first, last] = [numbers[0]!, numbers[numbers.length - 1]!];
    const inARow = last - first === numbers.length - 1;
    return { key, place, stops: at, label: first === last ? String(first) : inARow ? `${first}-${last}` : numbers.join(", ") };
  });
}
