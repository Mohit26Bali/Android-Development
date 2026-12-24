// A number that counts up to its target when it first appears (and again when the target changes).
// With "reduce motion" on, it shows the target at once.
import { useEffect, useRef, useState } from "react";

import { COUNT_UP_MS, countUpValue } from "../utils/countUp";
import { useReducedMotion } from "./useReducedMotion";

export function useCountUp(target: number): number {
  const reduced = useReducedMotion();
  const [value, setValue] = useState(reduced ? target : 0);
  const shown = useRef(value);
  shown.current = value;

  useEffect(() => {
    if (reduced) {
      setValue(target);
      return;
    }
    const from = shown.current;
    const startedAt = Date.now();
    let frame = 0;
    const tick = () => {
      const progress = (Date.now() - startedAt) / COUNT_UP_MS;
      setValue(countUpValue(from, target, progress));
      if (progress < 1) frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [target, reduced]);

  return value;
}
