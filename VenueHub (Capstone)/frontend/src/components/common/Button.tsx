/**
 * Button.tsx: the app's button.
 *
 * Layer:   component (reusable, no business logic)
 * Uses:    theme (colours, spacing, text style)
 * Used by: LoginScreen, StatusBanner's retry, and every screen with an action
 * Why:     the design system's rules in one place: 48 high, label names the result ("Sign in", never "OK"),
 *          disabled while a request is in flight so a double tap cannot send twice, and a destructive
 *          variant outlined in red. One primary button per screen.
 */
import { ActivityIndicator, StyleSheet, Text } from "react-native";

import { PressScale } from "@/components/motion/PressScale";

import { colors, radius, TOUCH_MIN, type } from "@/theme";

type Variant = "primary" | "secondary" | "danger";

interface ButtonProps {
  label: string;
  onPress: () => void;
  variant?: Variant;
  /** Shows a spinner and ignores taps. Use while the request is running. */
  loading?: boolean;
  disabled?: boolean;
}

// Background, border and label colours for each look, in its normal and pressed state.
function look(variant: Variant, pressed: boolean) {
  switch (variant) {
    case "secondary":
      return { background: pressed ? colors.primaryTint : colors.surface, border: colors.borderControl, text: colors.primary };
    case "danger":
      return { background: pressed ? colors.dangerTint : colors.surface, border: colors.danger, text: colors.danger };
    default:
      return { background: pressed ? colors.primaryPressed : colors.primary, border: "transparent", text: colors.onPrimary };
  }
}

export function Button({ label, onPress, variant = "primary", loading = false, disabled = false }: ButtonProps) {
  const inactive = disabled || loading;
  return (
    <PressScale
      scaleTo={0.96}
      feel="light"
      accessibilityRole="button"
      accessibilityState={{ disabled: inactive, busy: loading }}
      disabled={inactive}
      onPress={onPress}
      style={({ pressed }) => {
        const { background, border } = look(variant, pressed);
        return [styles.base, { backgroundColor: background, borderColor: border }, inactive && styles.inactive];
      }}
    >
      {({ pressed }) =>
        loading ? (
          <ActivityIndicator color={look(variant, pressed).text} />
        ) : (
          <Text style={[styles.label, { color: look(variant, pressed).text }]}>{label}</Text>
        )
      }
    </PressScale>
  );
}

const styles = StyleSheet.create({
  base: {
    minHeight: TOUCH_MIN,
    borderRadius: radius.md,
    borderWidth: 1.5,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 16,
  },
  inactive: { opacity: 0.6 },
  label: { ...type.button },
});
