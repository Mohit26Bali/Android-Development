/**
 * Wiggle.tsx: rocks its content side to side now and then, to say "look here".
 *
 * Layer:   component (motion)
 * Uses:    useReduceMotion, Animated
 * Used by: WelcomeBanner (the bell, while something is unread)
 * Why:     a still dot is easy to miss; a bell that rings a little every few seconds is not, and it stops when there is
 *          nothing unread (`active` false) or when animations are off.
 */
import { ReactNode, useEffect, useRef } from "react";
import { Animated } from "react-native";

import { useReduceMotion } from "./useReduceMotion";

export function Wiggle({ children, active }: { children: ReactNode; active: boolean }) {
  const reduce = useReduceMotion();
  const turn = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    if (!active || reduce) return;
    const ring = Animated.sequence([
      Animated.timing(turn, { toValue: 1, duration: 90, useNativeDriver: true }),
      Animated.timing(turn, { toValue: -1, duration: 160, useNativeDriver: true }),
      Animated.timing(turn, { toValue: 0.6, duration: 130, useNativeDriver: true }),
      Animated.timing(turn, { toValue: -0.4, duration: 120, useNativeDriver: true }),
      Animated.timing(turn, { toValue: 0, duration: 100, useNativeDriver: true }),
      Animated.delay(3500),
    ]);
    const loop = Animated.loop(ring);
    loop.start();
    return () => loop.stop();
  }, [active, reduce, turn]);
  return <Animated.View style={{ transform: [{ rotate: turn.interpolate({ inputRange: [-1, 1], outputRange: ["-18deg", "18deg"] }) }] }}>{children}</Animated.View>;
}
