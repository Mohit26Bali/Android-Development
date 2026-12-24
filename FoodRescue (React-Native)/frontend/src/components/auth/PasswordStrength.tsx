// Shows how good the password being typed is: a four-part bar, a word (Weak, Fair, Good, Strong) and the checklist
// of rules, each with a tick or an empty circle. The word and the marks carry the meaning, not only the colour.
import { StyleSheet, Text, View } from "react-native";

import { brand, radius, semantic, spacing, theme, typography } from "../../theme";
import { passwordChecks, passwordStrength, StrengthLabel } from "../../utils/password";

const COLOURS: Record<StrengthLabel, string> = {
  Weak: semantic.danger.main,
  Fair: brand.orangeDark,
  Good: theme.colors.primary,
  Strong: brand.forestDark,
};

export function PasswordStrength({ password }: { password: string }) {
  const strength = passwordStrength(password);
  if (!strength) return null;
  const colour = COLOURS[strength.label];

  return (
    <View style={styles.container} accessibilityLiveRegion="polite">
      <View style={styles.header}>
        <View style={styles.bar}>
          {[1, 2, 3, 4].map((segment) => (
            <View key={segment} style={[styles.segment, { backgroundColor: segment <= strength.level ? colour : theme.colors.border }]} />
          ))}
        </View>
        <Text style={[styles.label, { color: colour }]}>{strength.label}</Text>
      </View>
      {passwordChecks(password).map((check) => (
        <Text key={check.id} style={[styles.check, check.met && styles.met]} accessibilityLabel={`${check.label}: ${check.met ? "done" : "not yet"}`}>
          {check.met ? "✓" : "○"}  {check.label}
        </Text>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { gap: spacing.xxs, marginTop: -spacing.xs },
  header: { flexDirection: "row", alignItems: "center", gap: spacing.md, marginBottom: spacing.xs },
  bar: { flex: 1, flexDirection: "row", gap: spacing.xs },
  segment: { flex: 1, height: 6, borderRadius: radius.pill },
  label: { width: 56, textAlign: "right", fontSize: typography.fontSize.md, fontWeight: typography.fontWeight.bold },
  check: { fontSize: typography.fontSize.sm, color: theme.colors.textSecondary },
  met: { color: brand.forestDark },
});
