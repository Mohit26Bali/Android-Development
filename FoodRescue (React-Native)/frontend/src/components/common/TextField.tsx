// The app's one text input: a label above, the input, and a message below.
//
//   <TextField label="Email" value={email} onChangeText={setEmail}
//              keyboardType="email-address" autoCapitalize="none" error={errors.email} />
//   <TextField label="Notes" value={notes} onChangeText={setNotes} multiline maxLength={1000} showCount />
//
// It accepts every normal TextInput property (keyboardType, maxLength, returnKeyType...).
// Change `shakeSignal` (e.g. add 1) to shake the field when a submit was rejected.
import { Ref, useState } from "react";
import { Animated, Pressable, StyleProp, StyleSheet, Text, TextInput, TextInputInstance, TextInputProps, View, ViewStyle } from "react-native";

import { useShake } from "../../hooks/useShake";
import { components, spacing, typography } from "../../theme";
import {
  FIELD_BACKGROUND,
  FIELD_DISABLED_BACKGROUND,
  FIELD_ERROR,
  FIELD_LABEL,
  FIELD_PLACEHOLDER,
  FIELD_TEXT,
  getBorderColor,
} from "./fieldStyles";

interface TextFieldProps extends Omit<TextInputProps, "style"> {
  label: string;
  error?: string; // shown in red under the field; also turns the border red
  helper?: string; // small grey hint under the field (hidden while there is an error)
  showCount?: boolean; // "12/1000" under the field (needs maxLength)
  shakeSignal?: number;
  containerStyle?: StyleProp<ViewStyle>;
  inputRef?: Ref<TextInputInstance>; // lets a screen move the cursor here (e.g. from the email field)
}

export function TextField({
  label,
  error,
  helper,
  showCount,
  shakeSignal,
  containerStyle,
  inputRef,
  secureTextEntry,
  multiline,
  editable = true,
  onFocus,
  onBlur,
  ...inputProps
}: TextFieldProps) {
  const [focused, setFocused] = useState(false);
  const [hidden, setHidden] = useState(!!secureTextEntry); // password dots on/off
  const hasError = !!error;
  const shake = useShake(shakeSignal, hasError);
  const counter = showCount && inputProps.maxLength ? `${(inputProps.value ?? "").length}/${inputProps.maxLength}` : null;

  return (
    <Animated.View style={[containerStyle, shake]}>
      <Text style={styles.label}>{label}</Text>

      <View
        style={[
          styles.box,
          multiline && styles.boxMultiline,
          { borderColor: getBorderColor(focused, hasError), backgroundColor: editable ? FIELD_BACKGROUND : FIELD_DISABLED_BACKGROUND },
        ]}
      >
        <TextInput
          {...inputProps}
          ref={inputRef}
          style={[styles.input, multiline && styles.inputMultiline]}
          placeholderTextColor={FIELD_PLACEHOLDER}
          accessibilityLabel={label}
          editable={editable}
          multiline={multiline}
          secureTextEntry={secureTextEntry ? hidden : false}
          onFocus={(e) => {
            setFocused(true);
            onFocus?.(e);
          }}
          onBlur={(e) => {
            setFocused(false);
            onBlur?.(e);
          }}
        />

        {secureTextEntry ? (
          <Pressable
            onPress={() => setHidden((value) => !value)}
            hitSlop={12}
            accessibilityRole="button"
            accessibilityLabel={hidden ? "Show password" : "Hide password"}
          >
            <Text style={styles.toggle}>{hidden ? "Show" : "Hide"}</Text>
          </Pressable>
        ) : null}
      </View>

      {hasError || helper || counter ? (
        <View style={styles.below}>
          {hasError ? (
            // "polite" makes screen readers announce the message when it appears
            <Text style={[styles.message, styles.error]} accessibilityLiveRegion="polite">
              {error}
            </Text>
          ) : helper ? (
            <Text style={[styles.message, styles.helper]}>{helper}</Text>
          ) : (
            <View style={styles.message} />
          )}
          {counter ? <Text style={styles.counter}>{counter}</Text> : null}
        </View>
      ) : null}
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  label: {
    fontSize: typography.fontSize.md,
    fontWeight: typography.fontWeight.semibold,
    color: FIELD_LABEL,
    marginBottom: spacing.xs,
  },
  box: {
    flexDirection: "row",
    alignItems: "center",
    minHeight: components.input.height,
    borderWidth: components.input.borderWidth,
    borderRadius: components.input.radius,
    paddingHorizontal: components.input.horizontalPadding,
    gap: spacing.sm,
  },
  boxMultiline: {
    alignItems: "flex-start",
    paddingVertical: spacing.md,
    minHeight: 104,
  },
  input: {
    flex: 1,
    fontSize: typography.fontSize.base,
    color: FIELD_TEXT,
    paddingVertical: 0, // Android adds its own padding; the box sets the height
  },
  inputMultiline: {
    minHeight: 80,
    textAlignVertical: "top", // Android starts multi-line text in the middle otherwise
  },
  toggle: {
    fontSize: typography.fontSize.md,
    fontWeight: typography.fontWeight.semibold,
    color: FIELD_LABEL,
  },
  below: { flexDirection: "row", alignItems: "flex-start", gap: spacing.sm, marginTop: spacing.xs },
  message: { flex: 1, fontSize: typography.fontSize.sm },
  error: { color: FIELD_ERROR },
  helper: { color: FIELD_LABEL },
  counter: { fontSize: typography.fontSize.sm, color: FIELD_LABEL },
});
