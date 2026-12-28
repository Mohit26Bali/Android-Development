/**
 * Pop.tsx: springs its content in from small, with a little overshoot.
 *
 * Layer:   component (motion)
 * Uses:    useReduceMotion, Animated
 * Used by: CelebrationModal (the success picture), LoginScreen (the logo)
 * Why:     the "ta-da" for a moment that deserves one: a booking made, a sign-in screen opening.
 */
import { ReactNode, useEffect, useRef } from "react";
import { Animated } from "react-native";

import { useReduceMotion } from "./useReduceMotion";

export function Pop({ children, delay = 0 }: { children: ReactNode; delay?: number }) {
  const reduce = useReduceMotion();
  const scale = useRef(new Animated.Value(reduce ? 1 : 0.4)).current;
  useEffect(() => {
    if (reduce) return scale.setValue(1);
    Animated.sequence([Animated.delay(delay), Animated.spring(scale, { toValue: 1, useNativeDriver: true, friction: 5, tension: 90 })]).start();
  }, [reduce, delay, scale]);
  return <Animated.View style={{ opacity: scale.interpolate({ inputRange: [0.4, 0.8, 1], outputRange: [0, 1, 1], extrapolate: "clamp" }), transform: [{ scale }] }}>{children}</Animated.View>;
}
