/**
 * ChoiceChips.tsx: a row of words to pick one from (a filter, or "which facility").
 *
 * Layer:   component
 * Uses:    theme
 * Used by: AdminReservationsScreen (All / Confirmed / Cancelled), BlockSlotsScreen (which facility)
 * Why:     Chip is only a label. This one is tappable, and the chosen option is solid petrol and announced as
 *          "selected", so the choice is never shown by colour alone. It scrolls sideways when the options do not fit.
 */
import { ScrollView, StyleSheet, Text } from "react-native";

import { PressScale } from "@/components/motion/PressScale";

import { colors, pressedBackground, radius, ripple, space, TOUCH_MIN, type } from "@/theme";

interface ChoiceChipsProps<K extends string | number> {
  options: { key: K; label: string }[];
  selected: K | null;
  onSelect: (key: K) => void;
}

export function ChoiceChips<K extends string | number>({ options, selected, onSelect }: ChoiceChipsProps<K>) {
  return (
    <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.row}>
      {options.map((option) => {
        const active = option.key === selected;
        return (
          <PressScale
            key={option.key}
            scaleTo={0.94}
            feel="select"
            accessibilityRole="button"
            accessibilityState={{ selected: active }}
            onPress={() => onSelect(option.key)}
            android_ripple={ripple}
            style={({ pressed }) => [styles.chip, active && styles.active, pressed && !active && styles.pressed]}
          >
            <Text style={[styles.label, active && styles.onActive]}>{option.label}</Text>
          </PressScale>
        );
      })}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  row: { gap: space[2], paddingVertical: space[1] },
  chip: { minHeight: TOUCH_MIN, paddingHorizontal: space[4], borderRadius: radius.md, borderWidth: 1, borderColor: colors.borderControl, backgroundColor: colors.surface, alignItems: "center", justifyContent: "center" },
  pressed: { backgroundColor: pressedBackground },
  active: { backgroundColor: colors.primary, borderColor: colors.primary },
  label: { ...type.label, color: colors.text },
  onActive: { color: colors.onPrimary },
});
