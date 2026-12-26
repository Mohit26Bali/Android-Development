/**
 * PasswordStrength.tsx: shows how good the password being typed is.
 *
 * Layer:   component
 * Uses:    utils/password (the rules, the same as the backend's), theme, Icon
 * Used by: SignUpScreen, under the password field
 * Why:     a four-part bar, a word (Weak, Fair, Good, Strong) and the checklist of rules, each with a tick or an
 *          empty circle, so the word and the marks carry the meaning, not only the colour. It appears once the
 *          person starts typing. The backend still enforces the rules.
 */
import { StyleSheet, Text, View } from "react-native";

import { Icon } from "@/components/common/Icon";
import { colors, radius, space, type } from "@/theme";
import { passwordChecks, passwordStrength, StrengthLabel } from "@/utils/password";

const LABEL_COLOURS: Record<StrengthLabel, string> = {
  Weak: colors.danger,
  Fair: colors.warning,
  Good: colors.primary,
  Strong: colors.success,
};

export function PasswordStrength({ password }: { password: string }) {
  const strength = passwordStrength(password);
  if (!strength) return null;
  const colour = LABEL_COLOURS[strength.label];

  return (
    <View style={styles.wrapper} accessibilityLiveRegion="polite">
      <View style={styles.header}>
        <View style={styles.bar}>
          {[1, 2, 3, 4].map((segment) => (
            <View key={segment} style={[styles.segment, { backgroundColor: segment <= strength.level ? colour : colors.border }]} />
          ))}
        </View>
        <Text style={[styles.label, { color: colour }]}>{strength.label}</Text>
      </View>
      {passwordChecks(password).map((check) => (
        <View key={check.id} style={styles.row} accessibilityLabel={`${check.label}: ${check.met ? "done" : "not yet"}`}>
          {check.met ? <Icon name="check" size={16} color={colors.success} /> : <View style={styles.ring} />}
          <Text style={[styles.check, check.met && styles.met]}>{check.label}</Text>
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: { gap: space[1] },
  header: { flexDirection: "row", alignItems: "center", gap: space[3], marginBottom: space[1] },
  bar: { flex: 1, flexDirection: "row", gap: space[1] },
  segment: { flex: 1, height: 6, borderRadius: radius.full },
  label: { ...type.label, width: 56, textAlign: "right" },
  row: { flexDirection: "row", alignItems: "center", gap: space[2] },
  ring: { width: 16, height: 16, borderRadius: radius.full, borderWidth: 1.5, borderColor: colors.borderControl },
  check: { ...type.bodySmall, color: colors.textMuted, flex: 1 },
  met: { color: colors.success },
});
