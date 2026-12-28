/**
 * BrandGradient.tsx: the navy-to-deep-teal background used on the brand bands, with optional drifting tickets.
 *
 * Layer:   component (motion)
 * Uses:    expo-linear-gradient, useReduceMotion, Animated, theme
 * Used by: LoginScreen (the top band), WelcomeBanner
 * Why:     flat navy is solid but plain. A diagonal gradient gives depth, and three soft ticket shapes drifting very slowly
 *          (like QueueEase's sign-in) give the brand a little life. `drift` is off on small banners so they stay calm.
 */
import { LinearGradient } from "expo-linear-gradient";
import { ReactNode, useEffect, useRef } from "react";
import { Animated, Easing, StyleProp, StyleSheet, View, ViewStyle } from "react-native";

import { colors } from "@/theme";
import { useReduceMotion } from "./useReduceMotion";

const SHAPES = [
  { left: "-6%", top: "8%", rotate: "-14deg", color: colors.highlight, size: 120 },
  { left: "62%", top: "40%", rotate: "12deg", color: colors.accent, size: 96 },
  { left: "30%", top: "-18%", rotate: "20deg", color: colors.highlight, size: 80 },
] as const;

export function BrandGradient({ children, style, drift = false }: { children: ReactNode; style?: StyleProp<ViewStyle>; drift?: boolean }) {
  const reduce = useReduceMotion();
  const t = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    if (!drift || reduce) return;
    const loop = Animated.loop(Animated.sequence([
      Animated.timing(t, { toValue: 1, duration: 7000, easing: Easing.inOut(Easing.sin), useNativeDriver: true }),
      Animated.timing(t, { toValue: 0, duration: 7000, easing: Easing.inOut(Easing.sin), useNativeDriver: true }),
    ]));
    loop.start();
    return () => loop.stop();
  }, [drift, reduce, t]);

  return (
    <LinearGradient colors={[colors.secondary, "#17525A"]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={[style, styles.clip]}>
      {drift
        ? SHAPES.map((s, i) => (
            <Animated.View
              key={i}
              pointerEvents="none"
              style={[styles.ticket, { left: s.left, top: s.top, width: s.size, height: s.size * 0.5, backgroundColor: s.color, transform: [{ rotate: s.rotate }, { translateX: t.interpolate({ inputRange: [0, 1], outputRange: [0, (i % 2 ? -1 : 1) * 22] }) }, { translateY: t.interpolate({ inputRange: [0, 1], outputRange: [0, (i % 2 ? 1 : -1) * 10] }) }] }]}
            />
          ))
        : null}
      <View>{children}</View>
    </LinearGradient>
  );
}

const styles = StyleSheet.create({
  clip: { overflow: "hidden" },
  ticket: { position: "absolute", borderRadius: 14, opacity: 0.14 },
});
