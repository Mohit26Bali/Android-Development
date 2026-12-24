// A row of choices with a white "thumb" that slides to the selected one. Used for the sort order.
import { useEffect, useRef, useState } from "react";
import { Animated, LayoutChangeEvent, Pressable, StyleSheet, Text, View } from "react-native";

import { useReducedMotion } from "../../hooks/useReducedMotion";
import { radius, spacing, theme, typography } from "../../theme";
import { haptics } from "../../utils/haptics";

const PADDING = 3;

interface SegmentedControlProps<T extends string> {
  label: string;
  options: { value: T; label: string }[];
  value: T;
  onChange: (value: T) => void;
}

export function SegmentedControl<T extends string>({ label, options, value, onChange }: SegmentedControlProps<T>) {
  const reduced = useReducedMotion();
  const [width, setWidth] = useState(0);
  const index = Math.max(0, options.findIndex((o) => o.value === value));
  const position = useRef(new Animated.Value(index)).current;

  useEffect(() => {
    if (reduced) position.setValue(index);
    else Animated.spring(position, { toValue: index, speed: 28, bounciness: 6, useNativeDriver: true }).start();
  }, [index, reduced]);

  const segment = width > 0 ? (width - PADDING * 2) / options.length : 0;

  return (
    <View
      accessibilityRole="tablist"
      accessibilityLabel={label}
      style={styles.track}
      onLayout={(e: LayoutChangeEvent) => setWidth(e.nativeEvent.layout.width)}
    >
      <Animated.View
        style={[
          styles.thumb,
          {
            width: segment,
            transform: [{ translateX: position.interpolate({ inputRange: options.map((_, i) => i), outputRange: options.map((_, i) => i * segment) }) }],
          },
        ]}
      />
      {options.map((option) => {
        const selected = option.value === value;
        return (
          <Pressable
            key={option.value}
            style={styles.segment}
            accessibilityRole="tab"
            accessibilityState={{ selected }}
            onPress={() => {
              if (!selected) haptics.selection();
              onChange(option.value);
            }}
          >
            <Text style={[styles.text, selected && styles.textSelected]} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.85}>
              {option.label}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  track: { flexDirection: "row", padding: PADDING, borderRadius: radius.lg, backgroundColor: theme.colors.border },
  thumb: { position: "absolute", top: PADDING, bottom: PADDING, left: PADDING, borderRadius: radius.md, backgroundColor: theme.colors.surface },
  segment: { flex: 1, minHeight: 40, alignItems: "center", justifyContent: "center", paddingHorizontal: spacing.sm },
  text: { fontSize: typography.fontSize.md, fontWeight: typography.fontWeight.medium, color: theme.colors.textSecondary },
  textSelected: { fontWeight: typography.fontWeight.bold, color: theme.colors.textPrimary },
});
