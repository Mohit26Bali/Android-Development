import { useEffect, useRef } from "react";
import { Easing, useReducedMotion, useSharedValue, withTiming } from "react-native-reanimated";

import { POLL_MS } from "./useLiveRoute";

/**
 * Moves the bus marker. Between two updates it glides at a steady speed;
 * a big jump (the bus was found again) is made quickly.
 */
export function useBusGlide(at: number, reach: number, stepMs = POLL_MS) {
  const still = useReducedMotion();
  const position = useSharedValue(at);
  const stretch = useSharedValue(Math.max(0, reach - at));
  const last = useRef(at);

  useEffect(() => {
    const jump = Math.abs(at - last.current) > 64;
    last.current = at;
    const timing = still
      ? { duration: 0 }
      : jump
        ? { duration: 500, easing: Easing.out(Easing.cubic) }
        : { duration: stepMs, easing: Easing.linear };
    position.value = withTiming(at, timing);
    stretch.value = withTiming(Math.max(0, reach - at), timing);
  }, [at, reach, still, stepMs, position, stretch]);

  return { position, stretch };
}
