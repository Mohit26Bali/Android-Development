/**
 * RowSkeleton.tsx: grey placeholder rows shown while a list or a form loads.
 *
 * Layer:   component
 * Uses:    theme
 * Used by: every screen that is not the facility list or a facility page (My bookings, Account, the administrator's lists
 *          and forms, Change booking, Edit profile)
 * Why:     the design system asks for skeleton tiles while loading, so the page keeps its shape and nothing jumps when the
 *          real content arrives. FacilitySkeleton is shaped like a facility card (a picture, then lines), which is wrong for a
 *          booking, a purpose or a form; these are plain rows: a title line and a shorter line.
 */
import { StyleSheet, View } from "react-native";

import { Shimmer } from "@/components/motion/Shimmer";
import { colors, radius, space } from "@/theme";

export function RowSkeleton({ count = 3 }: { count?: number }) {
  return (
    <View style={styles.list} accessibilityLabel="Loading" accessibilityRole="progressbar">
      {Array.from({ length: count }, (_, i) => (
        <Shimmer key={i} style={styles.row}>
          <View style={[styles.line, { width: "55%" }]} />
          <View style={[styles.line, { width: "80%", height: 12 }]} />
          <View style={[styles.line, { width: "35%", height: 12 }]} />
        </Shimmer>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  list: { gap: space[3] },
  row: { gap: space[2], padding: space[4], borderRadius: radius.lg, borderWidth: 1, borderColor: colors.border, backgroundColor: colors.surface },
  line: { height: 16, borderRadius: radius.sm, backgroundColor: colors.surfaceSunken },
});
