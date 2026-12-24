// A short left-right shake for a field that was just rejected. Trigger it by changing `signal`.
// Skipped when the phone's reduce-motion setting is on (the red message and the buzz still tell the person).
import { useEffect, useRef } from "react";
import { Animated, Easing } from "react-native";

import { useReducedMotion } from "./useReducedMotion";

export function useShake(signal: number | undefined, active: boolean) {
  const x = useRef(new Animated.Value(0)).current;
  const reduced = useReducedMotion();
  const last = useRef(signal);

  useEffect(() => {
    if (signal === undefined || signal === last.current) return;
    last.current = signal;
    if (!active || reduced) return;
    const step = (toValue: number) => Animated.timing(x, { toValue, duration: 55, easing: Easing.linear, useNativeDriver: true });
    Animated.sequence([step(9), step(-9), step(6), step(-6), step(0)]).start();
  }, [signal]);

  return { transform: [{ translateX: x }] };
}
