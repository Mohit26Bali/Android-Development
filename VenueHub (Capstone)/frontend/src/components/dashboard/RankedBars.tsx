/**
 * RankedBars.tsx: a ranking as horizontal bars: name, a bar as long as its share of the best, and the figures.
 *
 * Layer:   component
 * Uses:    theme
 * Used by: AdminDashboardScreen (top facilities)
 * Why:     "which facility earns the most" reads faster as bar lengths than as a table. The number is always written beside
 *          the bar, so the bar is a help and never the only information.
 */
import { StyleSheet, Text, View } from "react-native";

import { colors, radius, space, type } from "@/theme";

export interface Ranked {
  key: string;
  title: string;
  detail: string;
  value: number;
}

export function RankedBars({ items }: { items: Ranked[] }) {
  const max = Math.max(1, ...items.map((i) => i.value));
  return (
    <View style={styles.list}>
      {items.map((item, index) => (
        <View key={item.key} style={styles.row} accessible accessibilityLabel={`Number ${index + 1}: ${item.title}, ${item.detail}`}>
          <View style={styles.top}>
            <Text style={styles.title} numberOfLines={1}>{index + 1}. {item.title}</Text>
            <Text style={styles.detail}>{item.detail}</Text>
          </View>
          <View style={styles.track}>
            <View style={[styles.fill, { width: `${(item.value / max) * 100}%` }]} />
          </View>
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  list: { gap: space[3] },
  row: { gap: space[1] },
  top: { flexDirection: "row", justifyContent: "space-between", gap: space[2] },
  title: { ...type.label, color: colors.text, flex: 1 },
  detail: { ...type.bodySmall, color: colors.textMuted },
  track: { height: 8, borderRadius: radius.sm, backgroundColor: colors.surfaceSunken, overflow: "hidden" },
  fill: { height: 8, borderRadius: radius.sm, backgroundColor: colors.primary },
});
