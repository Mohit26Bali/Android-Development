/**
 * SlotChip.tsx: one bookable slot: its start time, and a word for its state.
 *
 * Layer:   component
 * Uses:    theme
 * Used by: SlotGrid
 * Why:     the design system's signature component. 56 high, three to a row. Every state has a word under the time
 *          ("Free", "Selected"), so colour is never the only signal. The server only sends slots that are free, so
 *          only these two states exist for now; "Yours", "Taken" and "Closed" would need the API to send a status
 *          for every slot.
 */
import { Pressable, StyleSheet, Text } from "react-native";

import { colors, pressedBackground, radius, ripple, type } from "@/theme";

interface SlotChipProps {
  time: string;
  selected: boolean;
  onPress: () => void;
}

export function SlotChip({ time, selected, onPress }: SlotChipProps) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ selected }}
      accessibilityLabel={`${time}, ${selected ? "selected" : "free"}`}
      onPress={onPress}
      android_ripple={ripple}
      style={({ pressed }) => [styles.chip, selected && styles.selected, pressed && !selected && styles.pressed]}
    >
      <Text style={[styles.time, selected && styles.onSelected]}>{time}</Text>
      <Text style={[styles.state, selected && styles.onSelected]}>{selected ? "Selected" : "Free"}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  chip: { width: "31.5%", height: 56, borderRadius: radius.sm, borderWidth: 1, borderColor: colors.borderControl, backgroundColor: colors.surface, alignItems: "center", justifyContent: "center" },
  pressed: { backgroundColor: pressedBackground },
  selected: { backgroundColor: colors.primary, borderColor: colors.primary },
  time: { ...type.time, color: colors.text },
  state: { ...type.caption, color: colors.textMuted },
  onSelected: { color: colors.onPrimary },
});
