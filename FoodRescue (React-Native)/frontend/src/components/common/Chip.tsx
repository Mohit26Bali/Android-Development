// A small pill used as a filter choice. Springs when pressed and pops when it becomes selected.
import { useEffect, useRef } from "react";
import { Animated, StyleSheet, Text } from "react-native";

import { useReducedMotion } from "../../hooks/useReducedMotion";
import { haptics } from "../../utils/haptics";
import { components, spacing, typography } from "../../theme";
import { getChipColors } from "./chipStyles";
import { PressableScale } from "./PressableScale";

interface ChipProps {
  label: string;
  selected: boolean;
  onPress: () => void;
}

export function Chip({ label, selected, onPress }: ChipProps) {
  const reduced = useReducedMotion();
  const pop = useRef(new Animated.Value(1)).current;
  const mounted = useRef(false);

  useEffect(() => {
    if (!mounted.current) {
      mounted.current = true;
      return;
    }
    if (!selected || reduced) return;
    Animated.sequence([
      Animated.spring(pop, { toValue: 1.08, speed: 60, bounciness: 8, useNativeDriver: true }),
      Animated.spring(pop, { toValue: 1, speed: 30, bounciness: 6, useNativeDriver: true }),
    ]).start();
  }, [selected]);

  return (
    <PressableScale
      onPress={() => {
        if (!selected) haptics.selection();
        onPress();
      }}
      hitSlop={{ top: 4, bottom: 4 }}
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ selected }}
      style={({ pressed }) => {
        const colors = getChipColors(selected, pressed);
        return [styles.chip, { backgroundColor: colors.background, borderColor: colors.border }];
      }}
    >
      {({ pressed }) => (
        <Animated.View style={{ transform: [{ scale: pop }] }}>
          <Text style={[styles.text, { color: getChipColors(selected, pressed).text }]}>{label}</Text>
        </Animated.View>
      )}
    </PressableScale>
  );
}

const styles = StyleSheet.create({
  chip: {
    minHeight: components.chip.height + 10,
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
