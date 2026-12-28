/**
 * useReduceMotion.ts: is the phone's "Remove animations / Reduce Motion" setting on?
 *
 * Layer:   component support
 * Used by: FadeInUp, PressScale, Pop, the bell wiggle, TabIcon
 * Why:     movement is decoration. People who turn animations off in the phone's settings (or who get dizzy from motion)
 *          must get the same app with everything simply appearing at once. Every animation in the app asks this first.
 */
import { useEffect, useState } from "react";
import { AccessibilityInfo } from "react-native";

export function useReduceMotion(): boolean {
  const [reduce, setReduce] = useState(false);
  useEffect(() => {
    let active = true;
    void AccessibilityInfo.isReduceMotionEnabled().then((on) => active && setReduce(on));
    const sub = AccessibilityInfo.addEventListener("reduceMotionChanged", setReduce);
    return () => {
      active = false;
      sub.remove();
    };
  }, []);
  return reduce;
}
