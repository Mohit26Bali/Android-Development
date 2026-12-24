// A search box with the brand magnifier and a clear button that appears once you type.
import { useState } from "react";
import { StyleSheet, TextInput, View } from "react-native";

import { components, spacing, theme, typography } from "../../theme";
import { FIELD_BACKGROUND, FIELD_PLACEHOLDER, FIELD_TEXT, getBorderColor } from "./fieldStyles";
import { Icon } from "./Icon";
import { PressableScale } from "./PressableScale";

interface SearchBarProps {
  value: string;
  onChangeText: (text: string) => void;
  placeholder?: string;
}

export function SearchBar({ value, onChangeText, placeholder = "Search food, donor or place" }: SearchBarProps) {
  const [focused, setFocused] = useState(false);

  return (
    <View style={[styles.box, { borderColor: getBorderColor(focused, false), backgroundColor: FIELD_BACKGROUND }]}>
      <Icon name="discover" size={22} />
      <TextInput
        value={value}
        onChangeText={onChangeText}
        placeholder={placeholder}
        placeholderTextColor={FIELD_PLACEHOLDER}
        accessibilityLabel="Search donations"
        returnKeyType="search"
        autoCorrect={false}
        autoCapitalize="none"
        onFocus={() => setFocused(true)}
        onBlur={() => setFocused(false)}
        style={styles.input}
      />
      {value.length > 0 ? (
        <PressableScale onPress={() => onChangeText("")} hitSlop={14} accessibilityRole="button" accessibilityLabel="Clear search">
          <View style={styles.cross}>
            <View style={[styles.stroke, { transform: [{ rotate: "45deg" }] }]} />
            <View style={[styles.stroke, { transform: [{ rotate: "-45deg" }] }]} />
          </View>
        </PressableScale>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  box: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.sm,
    minHeight: components.input.height,
    marginHorizontal: spacing.base,
    paddingHorizontal: components.input.horizontalPadding,
    borderRadius: components.input.radius,
    borderWidth: components.input.borderWidth,
  },
  input: { flex: 1, fontSize: typography.fontSize.base, color: FIELD_TEXT, paddingVertical: 0 },
  cross: { width: 20, height: 20, alignItems: "center", justifyContent: "center" },
  stroke: { position: "absolute", width: 18, height: 2.5, borderRadius: 2, backgroundColor: theme.colors.textSecondary },
});
