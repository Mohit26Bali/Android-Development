/**
 * TypingDots.tsx: three dots that bounce one after another while the assistant is working.
 *
 * Layer:   component
 * Uses:    react-native's Animated, useReduceMotion, theme
 * Used by: ChatSheet
 * Why:     a pause with no sign of life feels like a freeze. With "Remove animations" on, the dots just sit there.
 */
import { useEffect, useState } from "react";
import { Animated, Easing, StyleSheet, View } from "react-native";

import { useReduceMotion } from "@/components/motion/useReduceMotion";
import { colors, radius, space } from "@/theme";

export function TypingDots() {
  const reduce = useReduceMotion();
  const [dots] = useState(() => [new Animated.Value(0), new Animated.Value(0), new Animated.Value(0)]);
  useEffect(() => {
    if (reduce) return;
    const loops = dots.map((d, i) => Animated.loop(Animated.sequence([
      Animated.delay(i * 160),
      Animated.timing(d, { toValue: 1, duration: 280, easing: Easing.out(Easing.quad), useNativeDriver: true }),
      Animated.timing(d, { toValue: 0, duration: 280, easing: Easing.in(Easing.quad), useNativeDriver: true }),
      Animated.delay((2 - i) * 160 + 300),
    ])));
    loops.forEach((l) => l.start());
    return () => loops.forEach((l) => l.stop());
  }, [dots, reduce]);
  return (
    <View style={styles.row} accessibilityLabel="The assistant is typing" accessibilityRole="progressbar">
      {dots.map((d, i) => (
        <Animated.View key={i} style={[styles.dot, { opacity: d.interpolate({ inputRange: [0, 1], outputRange: [0.35, 1] }), transform: [{ translateY: d.interpolate({ inputRange: [0, 1], outputRange: [0, -5] }) }] }]} />
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: "row", gap: 5, paddingVertical: space[2], paddingHorizontal: space[1] },
  dot: { width: 8, height: 8, borderRadius: radius.full, backgroundColor: colors.primary },
});
