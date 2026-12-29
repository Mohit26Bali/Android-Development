/**
 * TextField.tsx: a labelled text box with an error line.
 *
 * Layer:   component (reusable, no business logic)
 * Uses:    theme, Icon (the warning icon beside an error)
 *          An optional fixed prefix (for example "+91" before a phone number) is shown inside the box, so people
 *          know what not to type.
 * Used by: LoginScreen, and later every form
 * Why:     the design system's rules: the label sits ABOVE (a placeholder is never the label); the box is 48
 *          high with a border strong enough to see; an error is a 2px red border plus a sentence (never colour
 *          alone). Password fields get a Show/Hide switch so people can check what they typed.
 *          The parent decides when to show an error (on submit, then as the person types).
 */
import { useState } from "react";
import { Pressable, StyleSheet, Text, TextInput, TextInputProps, View } from "react-native";

import { colors, pressedOpacity, radius, space, TOUCH_MIN, type } from "@/theme";
import { Icon } from "./Icon";

interface TextFieldProps {
  label: string;
  value: string;
  onChangeText: (text: string) => void;
  /** The error sentence. When set, the box turns red and the sentence appears underneath. */
  error?: string;
  /** A password box: hides the text, with a Show/Hide switch. */
  secure?: boolean;
  /** A taller box for longer text, such as an address. */
  multiline?: boolean;
  /** Fixed text before the typed text, such as "+91" for a phone number. It is shown, not typed. */
  prefix?: string;
  maxLength?: number;
  keyboardType?: TextInputProps["keyboardType"];
  autoCapitalize?: TextInputProps["autoCapitalize"];
  autoComplete?: TextInputProps["autoComplete"];
  returnKeyType?: TextInputProps["returnKeyType"];
  onSubmitEditing?: () => void;
  /** Called when the box gains or loses focus (the sign-in doorway reacts to it). */
  onFocusChange?: (focused: boolean) => void;
}

export function TextField({ label, value, onChangeText, error, secure = false, multiline = false, prefix, onFocusChange, ...inputProps }: TextFieldProps) {
  const [focused, setFocused] = useState(false);
  const [hidden, setHidden] = useState(secure);

  // Error wins over focus, focus wins over the normal border.
  const borderColor = error ? colors.danger : focused ? colors.focus : colors.borderControl;
  const borderWidth = error || focused ? 2 : 1;

  return (
    <View style={styles.wrapper}>
      <Text style={styles.label}>{label}</Text>
      <View style={[styles.box, { borderColor, borderWidth }]}>
        {prefix ? <Text style={styles.prefix}>{prefix}</Text> : null}
        <TextInput
          {...inputProps}
          style={[styles.input, multiline && styles.multiline]}
          multiline={multiline}
          value={value}
          onChangeText={onChangeText}
          secureTextEntry={hidden}
          autoCorrect={false}
          onFocus={() => {
            setFocused(true);
            onFocusChange?.(true);
          }}
          onBlur={() => {
            setFocused(false);
            onFocusChange?.(false);
          }}
          accessibilityLabel={label}
          placeholderTextColor={colors.textMuted}
        />
        {secure ? (
          <Pressable accessibilityRole="button" accessibilityLabel={hidden ? "Show password" : "Hide password"} onPress={() => setHidden((h) => !h)} style={({ pressed }) => [styles.toggle, pressed && { opacity: pressedOpacity }]}>
            <Text style={styles.toggleText}>{hidden ? "Show" : "Hide"}</Text>
          </Pressable>
        ) : null}
      </View>
      {error ? (
        <View style={styles.errorRow} accessibilityLiveRegion="polite">
          <Icon name="triangle-alert" size={16} color={colors.danger} />
          <Text style={styles.errorText}>{error}</Text>
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: { gap: space[2] },
  label: { ...type.label, color: colors.text },
  box: {
    minHeight: TOUCH_MIN,
    borderRadius: radius.md,
    backgroundColor: colors.surface,
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: space[3],
  },
  input: { flex: 1, ...type.body, color: colors.text, paddingVertical: space[2] },
  multiline: { minHeight: 88, textAlignVertical: "top" },
  prefix: { ...type.body, color: colors.textMuted, paddingRight: space[2], marginRight: space[2], borderRightWidth: 1, borderRightColor: colors.border },
  toggle: { minHeight: TOUCH_MIN, justifyContent: "center", paddingLeft: space[3] },
  toggleText: { ...type.label, color: colors.primary },
  errorRow: { flexDirection: "row", alignItems: "center", gap: space[2] },
  errorText: { ...type.bodySmall, color: colors.danger, flex: 1 },
});
