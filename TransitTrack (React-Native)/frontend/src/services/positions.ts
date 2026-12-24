import * as Location from "expo-location";

import type { PathPoint } from "../models/map";
import type { Fix } from "../models/ride";
import type { Place } from "../utils/nearby";
import { pointAt } from "../utils/path";

/** Where positions come from. Returns a function that stops them. */
export type PositionSource = (onFix: (fix: Fix) => void) => Promise<() => void>;

/** The phone's own GPS. Works while the app is open (that is all Expo Go allows). */
export const phonePositions: PositionSource = async (onFix) => {
  const watch = await Location.watchPositionAsync(
    { accuracy: Location.Accuracy.High, timeInterval: 5000, distanceInterval: 0 },
    ({ coords, timestamp }) =>
      onFix({ latitude: coords.latitude, longitude: coords.longitude, accuracy: coords.accuracy ?? 999, time: timestamp }),
  );
  return () => watch.remove();
};

const FIND_MS = 15_000;

/** Where the phone is now. A position from the last minute is good enough and much faster than a new one. */
export async function whereAmI(): Promise<Place> {
  let timer: ReturnType<typeof setTimeout> | undefined;
  const tooSlow = new Promise<never>((_, fail) => {
    timer = setTimeout(() => fail(new Error("No position")), FIND_MS);
  });
  const look = async () =>
    (await Location.getLastKnownPositionAsync({ maxAge: 60_000, requiredAccuracy: 200 })) ??
    (await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Balanced }));
  try {
    const { coords } = await Promise.race([look(), tooSlow]);
    return [coords.latitude, coords.longitude];
  } finally {
    clearTimeout(timer);
  }
}

const STEP_MS = 2000;
const METRES_PER_STEP = 110; // about 9 times a real bus, so a demo takes minutes, not half an hour

/** For a demo at a desk: pretends to drive along the road. The server marks such a bus as simulated. */
export const pretendPositions = (path: PathPoint[]): PositionSource => async (onFix) => {
  let metres = 0;
  const step = () => {
    const [latitude, longitude] = pointAt(path, metres);
    onFix({ latitude, longitude, accuracy: 8, time: Date.now() });
    metres += METRES_PER_STEP;
  };
  step();
  const timer = setInterval(step, STEP_MS);
  return () => clearInterval(timer);
};

export async function askForLocation(): Promise<"granted" | "denied" | "blocked" | "off"> {
  const permission = await Location.requestForegroundPermissionsAsync();
  if (!permission.granted) return permission.canAskAgain ? "denied" : "blocked";
  return (await Location.hasServicesEnabledAsync()) ? "granted" : "off";
}
