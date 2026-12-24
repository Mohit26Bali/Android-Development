// One "label: value" line, used on the profile and the donation details.
//
//   <InfoRow label="Email" value="donor@foodrescue.com" />
import { StyleSheet, Text, View } from "react-native";

import { spacing, theme, typography } from "../../theme";

export function InfoRow({ label, value }: { label: string; value: string }) {
  return (
    // Read together by screen readers: "Email, donor@foodrescue.com"
    <View style={styles.row} accessible accessibilityLabel={`${label}: ${value}`}>
      <Text style={styles.label}>{label}</Text>
      <Text style={styles.value}>{value}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  row: { gap: spacing.xxs },
  label: { fontSize: typography.fontSize.sm, fontWeight: typography.fontWeight.semibold, color: theme.colors.textSecondary },
  value: { fontSize: typography.fontSize.base, color: theme.colors.textPrimary },
});
