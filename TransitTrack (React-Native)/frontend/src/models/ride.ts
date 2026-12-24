export type Verdict = "ON_ROUTE" | "TOO_VAGUE" | "OFF_ROUTE" | "WRONG_WAY" | "TOO_FAST";
export type RideEnd = "STOPPED" | "ARRIVED" | "LEFT_ROUTE" | "TOO_LONG" | "REPLACED";

export interface Ride {
  id: number;
  routeId: number;
  untilStopId: number;
  simulated: boolean;
  /** Was the last position usable? Null before the first one. */
  verdict: Verdict | null;
  metres: number | null;
  /** Can others see this bus? If not yet, they will after visibleAfterStop. */
  visible: boolean;
  visibleAfterStop: string | null;
  ended: boolean;
  endReason: RideEnd | null;
}

export interface Fix {
  latitude: number;
  longitude: number;
  accuracy: number;
  /** When it was measured, on this phone's clock. */
  time: number;
}
