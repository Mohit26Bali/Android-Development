// One "at a glance" fact: a small label over a bold value. The urgent tone uses the dark orange on a soft orange.
import { StyleSheet, Text, View } from "react-native";

import { brand, radius, spacing, theme, typography } from "../../theme";
import { Fact } from "../../utils/donations";

export function FactTile({ fact }: { fact: Fact }) {
  const urgent = fact.tone === "urgent";
  return (
    <View style={[styles.tile, urgent && styles.tileUrgent]} accessible accessibilityLabel={`${fact.label}: ${fact.value}`}>
      <Text style={styles.label}>{fact.label}</Text>
      <Text style={[styles.value, urgent && styles.valueUrgent, fact.tone === "muted" && styles.valueMuted]} numberOfLines={2}>
        {fact.value}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  tile: { flex: 1, gap: spacing.xs, padding: spacing.md, borderRadius: radius.lg, backgroundColor: theme.colors.surface, borderWidth: 1, borderColor: theme.colors.border },
  tileUrgent: { backgroundColor: brand.orangeSoft, borderColor: brand.orangeSoft },
  label: { fontSize: typography.fontSize.sm, color: theme.colors.textSecondary },
  value: { fontSize: typography.fontSize.base, fontWeight: typography.fontWeight.bold, color: theme.colors.textPrimary },
  valueUrgent: { color: brand.orangeDark },
  valueMuted: { color: theme.colors.textSecondary },
});
