// A small pill used as a filter choice, e.g. the category row on the Discover screen.
//
//   <Chip label="Bakery" selected={category === "BAKERY"} onPress={() => setCategory("BAKERY")} />
import { Pressable, StyleSheet, Text } from "react-native";

import { components, spacing, typography } from "../../theme";
import { getChipColors } from "./chipStyles";

interface ChipProps {
  label: string;
  selected: boolean;
  onPress: () => void;
}

export function Chip({ label, selected, onPress }: ChipProps) {
  return (
    <Pressable
      onPress={onPress}
      hitSlop={{ top: 4, bottom: 4 }} // taller tap area than the pill itself
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ selected }}
      style={({ pressed }) => {
        const colors = getChipColors(selected, pressed);
        return [styles.chip, { backgroundColor: colors.background, borderColor: colors.border }];
      }}
    >
      {({ pressed }) => <Text style={[styles.text, { color: getChipColors(selected, pressed).text }]}>{label}</Text>}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  chip: {
    minHeight: components.chip.height + 10, // 40; with the 4 px tap extension above and below the tap area is 48
    paddingHorizontal: components.chip.horizontalPadding + spacing.xs,
    borderRadius: components.chip.radius,
    borderWidth: 1,
    alignItems: "center",
    justifyContent: "center",
  },
  text: {
    fontSize: typography.fontSize.md,
    fontWeight: typography.fontWeight.medium,
  },
});
