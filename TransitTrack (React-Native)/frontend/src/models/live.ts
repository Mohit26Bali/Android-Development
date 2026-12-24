import type { Report } from "./report";

/** How far a time can be trusted. Decided by the server; the app may lower it (when offline), never raise it. */
export type Confidence = "LIVE" | "AGEING" | "ESTIMATED" | "SCHEDULED";

export interface Arrival {
  stopId: number;
  sequenceNumber: number;
  plannedTime: string | null;
  confidence: Confidence;
  minMinutes: number | null;
  maxMinutes: number | null;
}

/** The bus is somewhere between metres (last seen) and reachMetres (as far as it could be by now). */
export interface Vehicle {
  metres: number;
  reachMetres: number;
  confidence: Confidence;
  secondsSinceSeen: number;
  lateMinutes: number;
  simulated: boolean;
}

export type CrowdLevel = "SEATS" | "STANDING" | "FULL";

/** How full riders say the bus is. Null when nobody said anything in the last 15 minutes. */
export interface Crowd {
  level: CrowdLevel;
  riders: number;
  minutesAgo: number;
}

export interface RouteLive {
  routeId: number;
  routeTime: string;
  totalMetres: number;
  /** Every bus that can be seen, front one first. */
  vehicles: Vehicle[];
  arrivals: Arrival[];
  alerts: Report[];
  crowd: Crowd | null;
  /** At least one bus is made up for a demo: always show the "Simulated" label. */
  simulated: boolean;
  /** Only for the server's own demo bus. */
  simulation: { speed: number; signalLost: boolean } | null;
}

export interface StopArrival {
  routeId: number;
  routeNumber: string;
  color: string;
  destination: string;
  arrival: Arrival;
  currentAlerts: number;
  simulated: boolean;
}
