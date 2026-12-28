/**
 * SwitchRow.tsx: an on/off choice with a label and a sentence saying what it means.
 *
 * Layer:   component
 * Uses:    theme
 * Used by: FacilityEditScreen ("Offer to members"), PurposeEditScreen
 * Why:     a bare switch says nothing. The label and the sentence below it name both states in words, so the choice is
 *          never only a colour. The whole row is one touch target of at least 48 high.
 */
import { StyleSheet, Switch, Text, View } from "react-native";

import { colors, radius, space, TOUCH_MIN, type } from "@/theme";

interface SwitchRowProps {
  label: string;
  /** What each state means, e.g. "Members can book it" / "Hidden from members". */
  description: string;
  value: boolean;
  onChange: (value: boolean) => void;
}

export function SwitchRow({ label, description, value, onChange }: SwitchRowProps) {
  return (
    <View style={styles.row}>
      <View style={styles.text}>
        <Text style={styles.label}>{label}</Text>
        <Text style={styles.description}>{description}</Text>
      </View>
      <Switch
        value={value}
        onValueChange={onChange}
        accessibilityLabel={label}
        trackColor={{ false: colors.borderControl, true: colors.primary }}
        thumbColor={colors.surface}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: "row", alignItems: "center", gap: space[3], minHeight: TOUCH_MIN, padding: space[3], borderRadius: radius.md, borderWidth: 1, borderColor: colors.border, backgroundColor: colors.surface },
  text: { flex: 1, gap: 2 },
  label: { ...type.label, color: colors.text },
  description: { ...type.bodySmall, color: colors.textMuted },
});
