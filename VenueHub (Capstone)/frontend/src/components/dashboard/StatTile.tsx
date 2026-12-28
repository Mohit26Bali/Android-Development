/**
 * StatTile.tsx: one big number with a label and a small hint underneath.
 *
 * Layer:   component
 * Uses:    theme
 * Used by: AdminDashboardScreen, ActivityCard
 * Why:     the dashboard's first look: four numbers an administrator checks every morning. `tone` colours the number for
 *          something that wants attention (money, a warning) and never carries meaning on its own: the label says it too.
 */
import { StyleSheet, Text, View } from "react-native";

import { colors, radius, space, type } from "@/theme";

interface Props {
  label: string;
  value: string;
  hint?: string;
  tone?: "default" | "primary" | "warning";
}

export function StatTile({ label, value, hint, tone = "default" }: Props) {
  const color = tone === "primary" ? colors.primary : tone === "warning" ? colors.warning : colors.text;
  return (
    <View style={styles.tile} accessible accessibilityLabel={`${label}: ${value}${hint ? `, ${hint}` : ""}`}>
      <Text style={styles.label}>{label}</Text>
      <Text style={[styles.value, { color }]} numberOfLines={1} adjustsFontSizeToFit>{value}</Text>
      {hint ? <Text style={styles.hint}>{hint}</Text> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  tile: { flexGrow: 1, flexBasis: "46%", gap: 2, padding: space[4], borderRadius: radius.lg, borderWidth: 1, borderColor: colors.border, backgroundColor: colors.surface },
  label: { ...type.bodySmall, color: colors.textMuted },
  value: { ...type.display },
  hint: { ...type.caption, color: colors.textMuted },
});
