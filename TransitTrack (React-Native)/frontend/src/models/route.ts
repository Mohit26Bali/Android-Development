export interface Route {
  id: number;
  routeNumber: string;
  origin: string;
  destination: string;
  displayName: string;
  serviceLabel: string;
  /** This route's own colour, dark enough for white text. */
  color: string;
  active: boolean;
  stopCount: number;
  currentAlerts: number;
  /** Times the bus leaves the first stop. Only filled in for a single route, not in the list. */
  departures: string[];
}

export interface RouteStop {
  stopId: number;
  name: string;
  area: string;
  sequenceNumber: number;
  minutesFromStart: number;
  metresFromStart: number;
  plannedTime: string | null;
}
