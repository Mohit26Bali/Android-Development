/**
 * Chip.tsx: a small label, such as "Court" or "For you".
 *
 * Layer:   component
 * Uses:    theme
 * Used by: FacilityCard, FacilityDetailScreen, AccountScreen (the interests)
 * Why:     a word on a tint. It always carries text, never colour alone. Marigold is NOT used here: in this
 *          design it means "yours" (a slot you hold) and nothing else.
 */
import { StyleSheet, Text, View } from "react-native";

import { colors, radius, space, type } from "@/theme";

export function Chip({ label, tone = "neutral" }: { label: string; tone?: "neutral" | "primary" }) {
  const primary = tone === "primary";
  return (
    <View style={[styles.chip, primary ? styles.primaryBackground : styles.neutralBackground]}>
      <Text style={[styles.label, { color: primary ? colors.primary : colors.textMuted }]}>{label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  chip: { paddingHorizontal: space[2], paddingVertical: 2, borderRadius: radius.sm, alignSelf: "flex-start" },
  primaryBackground: { backgroundColor: colors.primaryTint },
  neutralBackground: { backgroundColor: colors.surfaceSunken },
  label: { ...type.caption },
});
