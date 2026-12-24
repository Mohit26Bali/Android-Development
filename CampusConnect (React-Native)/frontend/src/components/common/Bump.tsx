import { useEffect, type ReactNode } from "react";
import type { StyleProp, ViewStyle } from "react-native";
import Animated, { Easing, useAnimatedStyle, useReducedMotion, useSharedValue, withTiming } from "react-native-reanimated";

/** Gives its content a small upward nudge when `on` changes. The content itself is never hidden, not even for a moment. */
export function Bump({ on, style, children }: { on: string; style?: StyleProp<ViewStyle>; children: ReactNode }) {
  const still = useReducedMotion();
  const y = useSharedValue(0);
  useEffect(() => {
    if (still) return;
    y.value = 14;
    y.value = withTiming(0, { duration: 260, easing: Easing.out(Easing.back(1.6)) });
  }, [on, still, y]);
  const animated = useAnimatedStyle(() => ({ transform: [{ translateY: y.value }] }));
  return <Animated.View style={[style, animated]}>{children}</Animated.View>;
}
