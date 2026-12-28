/**
 * TextLink.tsx: a quiet text button, for secondary actions such as "Skip for now" or "Sign in".
 *
 * Layer:   component
 * Uses:    theme
 * Used by: LoginScreen, SignUpScreen, ContactScreen, InterestsScreen, ReservationCard (give up), AdminReservationCard, AccountScreen (sign out)
 * Why:     the design system allows ONE primary button per screen; everything else is a text link so the main
 *          action stays obvious. It is 48 high for easy tapping and underlined so it reads as tappable.
 */
import { Pressable, StyleSheet, Text } from "react-native";

import { colors, pressedOpacity, TOUCH_MIN, type } from "@/theme";

interface TextLinkProps {
  label: string;
  onPress: () => void;
  disabled?: boolean;
  /** "danger" is for a quiet destructive choice (red, still a link), so the red outlined button is not repeated on every row. */
  tone?: "primary" | "danger";
}

export function TextLink({ label, onPress, disabled = false, tone = "primary" }: TextLinkProps) {
  return (
    <Pressable accessibilityRole="link" accessibilityState={{ disabled }} disabled={disabled} onPress={onPress} style={({ pressed }) => [styles.pressable, pressed && { opacity: pressedOpacity }]}>
      <Text style={[styles.label, tone === "danger" && styles.danger, disabled && styles.disabled]}>{label}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  pressable: { minHeight: TOUCH_MIN, alignItems: "center", justifyContent: "center" },
  label: { ...type.label, color: colors.primary, textDecorationLine: "underline" },
  danger: { color: colors.danger },
  disabled: { opacity: 0.5 },
});
