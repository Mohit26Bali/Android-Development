/**
 * Shimmer.tsx: a soft band of light sweeping across grey placeholder shapes while something loads.
 *
 * Layer:   component (motion)
 * Uses:    expo-linear-gradient, useReduceMotion, Animated
 * Used by: RowSkeleton, FacilitySkeleton
 * Why:     static grey boxes look frozen, as if the app hung; a moving highlight says "working on it". It wraps the
 *          placeholder, clips the light to its shape, and sits still when animations are off.
 */
import { LinearGradient } from "expo-linear-gradient";
import { ReactNode, useEffect, useRef, useState } from "react";
import { Animated, Easing, LayoutChangeEvent, StyleProp, StyleSheet, View, ViewStyle } from "react-native";

import { useReduceMotion } from "./useReduceMotion";

export function Shimmer({ children, style, label }: { children: ReactNode; style?: StyleProp<ViewStyle>; label?: string }) {
  const reduce = useReduceMotion();
  const [width, setWidth] = useState(0);
  const sweep = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    if (reduce || width === 0) return;
    const loop = Animated.loop(Animated.timing(sweep, { toValue: 1, duration: 1300, easing: Easing.inOut(Easing.quad), useNativeDriver: true }));
    loop.start();
    return () => loop.stop();
  }, [reduce, width, sweep]);

  return (
    <View style={[style, styles.clip]} accessibilityRole={label ? "progressbar" : undefined} accessibilityLabel={label} onLayout={(e: LayoutChangeEvent) => setWidth(e.nativeEvent.layout.width)}>
      {children}
      {reduce || width === 0 ? null : (
        <Animated.View pointerEvents="none" style={[StyleSheet.absoluteFill, { transform: [{ translateX: sweep.interpolate({ inputRange: [0, 1], outputRange: [-width, width] }) }] }]}>
          <LinearGradient colors={["rgba(255,255,255,0)", "rgba(255,255,255,0.65)", "rgba(255,255,255,0)"]} start={{ x: 0, y: 0.5 }} end={{ x: 1, y: 0.5 }} style={StyleSheet.absoluteFill} />
        </Animated.View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({ clip: { overflow: "hidden" } });
