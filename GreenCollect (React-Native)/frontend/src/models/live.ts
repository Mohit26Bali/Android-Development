export interface Place {
  latitude: number;
  longitude: number;
}

/** Where the collector is. Everything but state is null when it is OFF; LOST = this is where they were last seen. */
export interface Live {
  state: "OFF" | "LIVE" | "LOST";
  latitude: number | null;
  longitude: number | null;
  secondsAgo: number | null;
  /** A straight line. Null when the pickup is not on the map, like stopsBefore. */
  metres: number | null;
  stopsBefore: number | null;
}
