// Fades and rises into place when it first appears. Only the first rows of a list animate.
import { ReactNode, useEffect, useRef } from "react";
import { Animated, Easing, StyleProp, ViewStyle } from "react-native";

import { useReducedMotion } from "../../hooks/useReducedMotion";
import { entryDelay, motion, shouldAnimateEntry } from "../../utils/motion";

interface FadeInViewProps {
  index?: number;
  children: ReactNode;
  style?: StyleProp<ViewStyle>;
}

export function FadeInView({ index = 0, children, style }: FadeInViewProps) {
  const reduced = useReducedMotion();
  const animate = !reduced && shouldAnimateEntry(index);
  const progress = useRef(new Animated.Value(animate ? 0 : 1)).current;

  useEffect(() => {
    if (!animate) return;
    Animated.timing(progress, {
      toValue: 1,
      duration: motion.entry,
      delay: entryDelay(index),
      easing: Easing.out(Easing.cubic),
      useNativeDriver: true,
    }).start();
  }, []);

  return (
    <Animated.View
      style={[style, { opacity: progress, transform: [{ translateY: progress.interpolate({ inputRange: [0, 1], outputRange: [12, 0] }) }] }]}
    >
      {children}
    </Animated.View>
  );
}
