/**
 * TypeShare.tsx: one stacked bar showing how bookings split between courts, halls and rooms, with a legend of the numbers.
 *
 * Layer:   component
 * Uses:    theme, utils/facilities (the type words)
 * Used by: AdminDashboardScreen
 * Why:     the three colours (teal, navy, amber) are never the only clue: each segment is named in the legend with its count
 *          and percentage.
 */
import { StyleSheet, Text, View } from "react-native";

import { colors, radius, space, type } from "@/theme";

const LOOK = {
  COURT: { label: "Courts", color: colors.primary },
  HALL: { label: "Halls", color: colors.secondary },
  ROOM: { label: "Rooms", color: colors.accent },
} as const;

export function TypeShare({ shares }: { shares: { type: "COURT" | "HALL" | "ROOM"; bookings: number }[] }) {
  const total = shares.reduce((sum, s) => sum + s.bookings, 0);
  if (total === 0) return <Text style={styles.none}>No bookings in this period.</Text>;
  return (
    <View style={styles.box}>
      <View style={styles.bar}>
        {shares.filter((s) => s.bookings > 0).map((s) => (
          <View key={s.type} style={{ flex: s.bookings, backgroundColor: LOOK[s.type].color }} />
        ))}
      </View>
      <View style={styles.legend}>
        {shares.map((s) => (
          <View key={s.type} style={styles.item} accessible accessibilityLabel={`${LOOK[s.type].label}: ${s.bookings} bookings`}>
            <View style={[styles.dot, { backgroundColor: LOOK[s.type].color }]} />
            <Text style={styles.text}>{LOOK[s.type].label} {s.bookings} ({Math.round((s.bookings / total) * 100)}%)</Text>
          </View>
        ))}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  box: { gap: space[3] },
  bar: { flexDirection: "row", height: 14, borderRadius: radius.full, overflow: "hidden", gap: 2 },
  legend: { flexDirection: "row", flexWrap: "wrap", gap: space[4] },
  item: { flexDirection: "row", alignItems: "center", gap: space[2] },
  dot: { width: 10, height: 10, borderRadius: 5 },
  text: { ...type.bodySmall, color: colors.text },
  none: { ...type.body, color: colors.textMuted },
});
