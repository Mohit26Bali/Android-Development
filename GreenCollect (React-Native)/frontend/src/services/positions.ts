import * as Location from "expo-location";

import type { Place } from "../models/live";
import { ApiError } from "./ApiError";

const FIND_MS = 15_000;
const TOO_VAGUE = 200; // metres; a worse position would put the truck in the wrong street

const refused = {
  denied: "Location was not allowed. You can try again.",
  blocked: "Location is switched off for this app. Allow it in your phone's settings, under Apps.",
  off: "Location is switched off on this phone. Switch it on and try again.",
};

/** Asks at the moment it is needed. Throws a message for the screen if the answer is no. */
export async function askForLocation() {
  const permission = await Location.requestForegroundPermissionsAsync();
  if (!permission.granted) throw new ApiError(403, refused[permission.canAskAgain ? "denied" : "blocked"]);
  if (!(await Location.hasServicesEnabledAsync())) throw new ApiError(403, refused.off);
}

/** The phone's GPS, every few seconds while the app is open (that is all Expo Go allows). Returns how to stop it. */
export async function watchPosition(onPlace: (place: Place) => void) {
  const watch = await Location.watchPositionAsync({ accuracy: Location.Accuracy.High, timeInterval: 5000, distanceInterval: 0 }, ({ coords }) => {
    if ((coords.accuracy ?? 999) <= TOO_VAGUE) onPlace({ latitude: coords.latitude, longitude: coords.longitude });
  });
  return () => watch.remove();
}

/** Where the phone is now. */
export async function whereAmI(): Promise<Place> {
  await askForLocation();
  let timer: ReturnType<typeof setTimeout> | undefined;
  const tooSlow = new Promise<never>((_, fail) => {
    timer = setTimeout(() => fail(new ApiError(408, "Your location could not be found. Try again near a window.")), FIND_MS);
  });
  try {
    const { coords } = await Promise.race([Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.High }), tooSlow]);
    return { latitude: coords.latitude, longitude: coords.longitude };
  } finally {
    clearTimeout(timer);
  }
}
