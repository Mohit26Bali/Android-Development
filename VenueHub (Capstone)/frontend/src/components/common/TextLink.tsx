/**
 * TextLink.tsx: a quiet text button, for secondary actions such as "Skip for now" or "Sign in".
 *
 * Layer:   component
 * Uses:    theme
 * Used by: LoginScreen, SignUpScreen, ContactScreen, InterestsScreen
 * Why:     the design system allows ONE primary button per screen; everything else is a text link so the main
 *          action stays obvious. It is 48 high for easy tapping and underlined so it reads as tappable.
 */
import { Pressable, StyleSheet, Text } from "react-native";

import { colors, TOUCH_MIN, type } from "@/theme";

interface TextLinkProps {
  label: string;
  onPress: () => void;
  disabled?: boolean;
}

export function TextLink({ label, onPress, disabled = false }: TextLinkProps) {
  return (
    <Pressable accessibilityRole="link" accessibilityState={{ disabled }} disabled={disabled} onPress={onPress} style={styles.pressable}>
      <Text style={[styles.label, disabled && styles.disabled]}>{label}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  pressable: { minHeight: TOUCH_MIN, alignItems: "center", justifyContent: "center" },
  label: { ...type.label, color: colors.primary, textDecorationLine: "underline" },
  disabled: { opacity: 0.5 },
});
