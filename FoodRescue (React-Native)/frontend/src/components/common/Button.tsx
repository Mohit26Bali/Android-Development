// The app's one button. Use it everywhere so every screen looks and behaves the same.
//
//   <Button title="Reserve" onPress={reserve} loading={saving} />
//   <Button title="Cancel" variant="secondary" onPress={goBack} />
import { ReactNode } from "react";
import { ActivityIndicator, StyleProp, StyleSheet, Text, View, ViewStyle } from "react-native";

import { components, typography } from "../../theme";
import { ButtonVariant, getButtonColors } from "./buttonStyles";
import { PressableScale } from "./PressableScale";

interface ButtonProps {
  title: string;
  onPress: () => void;
  variant?: ButtonVariant;
  size?: "md" | "lg"; // md = 48 high, lg = 56 high (both are comfortable to tap)
  loading?: boolean; // shows a spinner and ignores taps (stops accidental double-taps)
  disabled?: boolean; // greyed out and ignores taps
  icon?: ReactNode; // optional icon shown before the title
  style?: StyleProp<ViewStyle>;
}

export function Button({ title, onPress, variant = "primary", size = "md", loading = false, disabled = false, icon, style }: ButtonProps) {
  const inactive = disabled || loading;

  return (
    <PressableScale
      onPress={onPress}
      disabled={inactive}
      accessibilityRole="button"
      accessibilityLabel={title}
      accessibilityState={{ disabled: inactive, busy: loading }}
      style={({ pressed }) => {
        const colors = getButtonColors(variant, pressed);
        return [
          styles.base,
          { minHeight: components.button.height[size], backgroundColor: colors.background, borderColor: colors.border },
          disabled && styles.disabled, // only a disabled button fades; a loading one stays fully visible
          style,
        ];
      }}
    >
      {({ pressed }) => {
        const textColor = getButtonColors(variant, pressed).text;
        return loading ? (
          <ActivityIndicator color={textColor} />
        ) : (
          <View style={styles.content}>
            {icon}
            <Text style={[styles.title, { color: textColor }]} numberOfLines={1}>
              {title}
            </Text>
          </View>
        );
      }}
    </PressableScale>
  );
}

const styles = StyleSheet.create({
  base: {
    borderRadius: components.button.radius,
    borderWidth: 1,
    paddingHorizontal: components.button.horizontalPadding,
    alignItems: "center",
    justifyContent: "center",
  },
  content: {
    flexDirection: "row",
    alignItems: "center",
    gap: components.button.iconGap,
  },
  title: {
    fontSize: typography.fontSize.base,
    fontWeight: typography.fontWeight.semibold,
  },
  disabled: {
    opacity: 0.5,
  },
});