/**
 * FacilitySkeleton.tsx: a grey placeholder shaped like a facility card, shown while the list loads.
 *
 * Layer:   component
 * Uses:    theme
 * Used by: FacilitiesScreen (a few in a row while loading)
 * Why:     the design system asks for skeleton tiles while loading instead of a spinner: the page keeps its shape,
 *          so nothing jumps when the real cards arrive.
 */
import { StyleSheet, View } from "react-native";

import { Shimmer } from "@/components/motion/Shimmer";
import { colors, radius, space } from "@/theme";

export function FacilitySkeleton() {
  return (
    <Shimmer style={styles.card} label="Loading">
      <View style={styles.image} />
      <View style={styles.body}>
        <View style={[styles.line, { width: "60%" }]} />
        <View style={[styles.line, { width: "85%", height: 12 }]} />
        <View style={[styles.line, { width: "25%", height: 18 }]} />
      </View>
    </Shimmer>
  );
}

const styles = StyleSheet.create({
  card: { borderRadius: radius.lg, borderWidth: 1, borderColor: colors.border, backgroundColor: colors.surface, overflow: "hidden" },
  image: { aspectRatio: 3 / 2, backgroundColor: colors.surfaceSunken },
  body: { padding: space[3], gap: space[2] },
  line: { height: 16, borderRadius: radius.sm, backgroundColor: colors.surfaceSunken },
});
