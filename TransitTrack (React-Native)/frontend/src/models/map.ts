import type { Vehicle } from "./live";

/** [latitude, longitude, metres from the first stop] */
export type PathPoint = [number, number, number];

export interface MapRoute {
  id: number;
  routeNumber: string;
  color: string;
  destination: string;
  path: PathPoint[];
}

export interface MapStop {
  id: number;
  name: string;
  area: string;
  latitude: number;
  longitude: number;
  routeIds: number[];
}

export interface NetworkMapData {
  routes: MapRoute[];
  stops: MapStop[];
}

export interface LiveBuses {
  routeId: number;
  vehicles: Vehicle[];
}
