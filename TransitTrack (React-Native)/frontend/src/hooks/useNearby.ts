import { useState } from "react";

import { askForLocation, whereAmI } from "../services/positions";
import type { Place } from "../utils/nearby";

/** Finds out where the rider is, once, when asked. The place stays on the phone. */
export function useNearby() {
  const [me, setMe] = useState<Place>();
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState<string | null>(null);

  const find = async () => {
    setBusy(true);
    setProblem(null);
    try {
      const answer = await askForLocation();
      if (answer === "granted") setMe(await whereAmI());
      else setProblem(answer === "off" ? "Location is switched off on this phone." : answer === "blocked" ? "Allow location for this app in your phone's settings." : "Without your location we cannot find the nearest stop.");
    } catch {
      setProblem("Your location could not be found. Try again near a window or outside.");
    } finally {
      setBusy(false);
    }
  };
  const clear = () => {
    setMe(undefined);
    setProblem(null);
  };
  return { me, busy, problem, find, clear };
}
