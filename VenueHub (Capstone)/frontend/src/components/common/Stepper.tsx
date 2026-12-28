/**
 * Stepper.tsx: a number with minus and plus buttons (for "how many people").
 *
 * Layer:   component
 * Uses:    Icon, theme
 * Used by: BookingSheet
 * Why:     tapping is easier and safer than typing a number: the value cannot leave its limits, and each button is
 *          48 x 48. The hint ("Up to 4") says the limit out loud, and an error appears under it in words.
 */
import { Pressable, StyleSheet, Text, View } from "react-native";

import { colors, pressedBackground, radius, ripple, space, TOUCH_MIN, type } from "@/theme";
import { Icon } from "./Icon";

interface StepperProps {
  label: string;
  value: number;
  min: number;
  max: number;
  onChange: (value: number) => void;
  hint?: string;
  error?: string;
}

export function Stepper({ label, value, min, max, onChange, hint, error }: StepperProps) {
  return (
    <View style={styles.wrapper}>
      <Text style={styles.label}>{label}</Text>
      <View style={styles.row}>
        <Pressable accessibilityRole="button" accessibilityLabel={`Fewer, now ${value}`} disabled={value <= min} onPress={() => onChange(value - 1)} android_ripple={ripple} style={({ pressed }) => [styles.button, value <= min && styles.off, pressed && styles.pressed]}>
          <Text style={styles.sign}>-</Text>
        </Pressable>
        <Text style={styles.value} accessibilityLiveRegion="polite">
          {value}
        </Text>
        <Pressable accessibilityRole="button" accessibilityLabel={`More, now ${value}`} disabled={value >= max} onPress={() => onChange(value + 1)} android_ripple={ripple} style={({ pressed }) => [styles.button, value >= max && styles.off, pressed && styles.pressed]}>
          <Text style={styles.sign}>+</Text>
        </Pressable>
        {hint ? <Text style={styles.hint}>{hint}</Text> : null}
      </View>
      {error ? (
        <View style={styles.errorRow}>
          <Icon name="triangle-alert" size={16} color={colors.danger} />
          <Text style={styles.errorText}>{error}</Text>
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: { gap: space[2] },
  label: { ...type.label, color: colors.text },
  row: { flexDirection: "row", alignItems: "center", gap: space[3] },
  button: { width: TOUCH_MIN, height: TOUCH_MIN, borderRadius: radius.md, borderWidth: 1, borderColor: colors.borderControl, backgroundColor: colors.surface, alignItems: "center", justifyContent: "center" },
  pressed: { backgroundColor: pressedBackground },
  off: { opacity: 0.4 },
  sign: { ...type.title, color: colors.primary },
  value: { ...type.title, color: colors.text, minWidth: 32, textAlign: "center" },
  hint: { ...type.bodySmall, color: colors.textMuted, flex: 1 },
  errorRow: { flexDirection: "row", alignItems: "center", gap: space[2] },
  errorText: { ...type.bodySmall, color: colors.danger, flex: 1 },
});
