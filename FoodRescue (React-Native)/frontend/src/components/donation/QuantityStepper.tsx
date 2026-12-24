// "Quantity" with a - and a + button around a number you can also type. Never goes below 1 or above the maximum.
import { Animated, StyleSheet, Text, TextInput, View } from "react-native";

import { useShake } from "../../hooks/useShake";
import { components, radius, spacing, theme, typography } from "../../theme";
import { digitsOnly, stepQuantity } from "../../utils/donationForm";
import { haptics } from "../../utils/haptics";
import { FIELD_BACKGROUND, FIELD_BORDER, FIELD_ERROR, FIELD_LABEL, FIELD_PLACEHOLDER, FIELD_TEXT, getBorderColor } from "../common/fieldStyles";
import { PressableScale } from "../common/PressableScale";
import { useState } from "react";

interface QuantityStepperProps {
  value: string;
  onChange: (value: string) => void;
  error?: string;
  shakeSignal?: number;
  editable?: boolean;
}

function StepButton({ kind, onPress, disabled }: { kind: "minus" | "plus"; onPress: () => void; disabled: boolean }) {
  return (
    <PressableScale
      onPress={onPress}
      disabled={disabled}
      hitSlop={6}
      accessibilityRole="button"
      accessibilityLabel={kind === "minus" ? "Decrease quantity" : "Increase quantity"}
      style={[styles.stepButton, disabled && styles.stepDisabled]}
    >
      <View style={styles.glyph}>
        <View style={styles.bar} />
        {kind === "plus" ? <View style={[styles.bar, styles.barUpright]} /> : null}
      </View>
    </PressableScale>
  );
}

export function QuantityStepper({ value, onChange, error, shakeSignal, editable = true }: QuantityStepperProps) {
  const [focused, setFocused] = useState(false);
  const shake = useShake(shakeSignal, !!error);
  const number = Number.parseInt(value, 10);
  const step = (delta: number) => {
    haptics.selection();
    onChange(stepQuantity(value, delta));
  };

  return (
    <Animated.View style={[styles.container, shake]}>
      <Text style={styles.label}>Quantity</Text>
      <View style={styles.row}>
        <StepButton kind="minus" onPress={() => step(-1)} disabled={!editable || !(number > 1)} />
        <View style={[styles.box, { borderColor: getBorderColor(focused, !!error), backgroundColor: FIELD_BACKGROUND }]}>
          <TextInput
            value={value}
            onChangeText={(text) => onChange(digitsOnly(text))}
            keyboardType="number-pad"
            placeholder="1"
            placeholderTextColor={FIELD_PLACEHOLDER}
            maxLength={6}
            editable={editable}
            accessibilityLabel="Quantity"
            textAlign="center"
            onFocus={() => setFocused(true)}
            onBlur={() => setFocused(false)}
            style={styles.input}
          />
        </View>
        <StepButton kind="plus" onPress={() => step(1)} disabled={!editable} />
      </View>
      {error ? (
        <Text style={styles.error} accessibilityLiveRegion="polite">
          {error}
        </Text>
      ) : null}
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1.5, gap: spacing.xs },
  label: { fontSize: typography.fontSize.md, fontWeight: typography.fontWeight.semibold, color: FIELD_LABEL },
  row: { flexDirection: "row", alignItems: "center", gap: spacing.xs },
  box: { flex: 1, minHeight: components.input.height, borderWidth: components.input.borderWidth, borderRadius: components.input.radius, justifyContent: "center" },
  input: { fontSize: typography.fontSize.lg, fontWeight: typography.fontWeight.bold, color: FIELD_TEXT, paddingVertical: 0 },
  stepButton: { width: 44, height: components.input.height, borderRadius: radius.md, borderWidth: 1, borderColor: FIELD_BORDER, backgroundColor: theme.colors.surface, alignItems: "center", justifyContent: "center" },
  stepDisabled: { opacity: 0.4 },
  glyph: { width: 16, height: 16, alignItems: "center", justifyContent: "center" },
  bar: { position: "absolute", width: 16, height: 2.5, borderRadius: 2, backgroundColor: theme.colors.primary },
  barUpright: { transform: [{ rotate: "90deg" }] },
  error: { fontSize: typography.fontSize.sm, color: FIELD_ERROR },
});
