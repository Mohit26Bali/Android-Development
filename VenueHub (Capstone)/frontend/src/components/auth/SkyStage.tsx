/**
 * SkyStage.tsx: the header of the sign-in screen: a sky that matches the time of day, with a sun or a moon, and stars at night.
 *
 * Layer:   component
 * Uses:    expo-linear-gradient, useReduceMotion, theme, utils/sky
 * Used by: LoginScreen
 * Why:     it makes the first screen feel alive and a little different from every other login, and it costs nothing: a gradient, a disc and
 *          a few dots. The stars twinkle slowly (still when animations are off). The doorway and the greeting sit on top as children.
 */
import { LinearGradient } from "expo-linear-gradient";
import { ReactNode, useEffect, useState } from "react";
import { Animated, Easing, StyleSheet, View } from "react-native";

import { useReduceMotion } from "@/components/motion/useReduceMotion";
import { colors } from "@/theme";
import { Sky } from "@/utils/sky";

const STARS = [[12, 18, 3], [28, 52, 2], [46, 12, 2], [64, 40, 3], [78, 16, 2], [90, 58, 2], [20, 70, 2], [56, 72, 2]] as const; // x%, y%, size

export function SkyStage({ sky, children, style }: { sky: Sky; children: ReactNode; style?: object }) {
  const reduce = useReduceMotion();
  const [twinkle] = useState(() => new Animated.Value(0));
  useEffect(() => {
    if (reduce || !sky.stars) return;
    const loop = Animated.loop(Animated.sequence([
      Animated.timing(twinkle, { toValue: 1, duration: 1800, easing: Easing.inOut(Easing.sin), useNativeDriver: true }),
      Animated.timing(twinkle, { toValue: 0, duration: 1800, easing: Easing.inOut(Easing.sin), useNativeDriver: true }),
    ]));
    loop.start();
    return () => loop.stop();
  }, [reduce, sky.stars, twinkle]);

  return (
    <Animated.View style={[styles.stage, style]}>
      <LinearGradient colors={[sky.top, sky.bottom]} style={StyleSheet.absoluteFill} />
      {sky.stars ? STARS.map(([x, y, s], i) => (
        <Animated.View key={i} style={[styles.star, { left: `${x}%`, top: `${y}%`, width: s, height: s, borderRadius: s, opacity: twinkle.interpolate({ inputRange: [0, 1], outputRange: i % 2 ? [0.35, 1] : [1, 0.35] }) }]} />
      )) : null}
      <View style={[styles.body, sky.body === "sun" ? styles.sun : styles.moon]} />
      {children}
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  stage: { overflow: "hidden", alignItems: "center", justifyContent: "flex-end" },
  star: { position: "absolute", backgroundColor: "#FFFFFF" },
  body: { position: "absolute", top: 36, right: 28, width: 46, height: 46, borderRadius: 23 },
  sun: { backgroundColor: colors.accent, opacity: 0.9, shadowColor: colors.accent, shadowOpacity: 0.8, shadowRadius: 20, elevation: 4 },
  moon: { backgroundColor: "#F6F4EE", opacity: 0.95 },
});
