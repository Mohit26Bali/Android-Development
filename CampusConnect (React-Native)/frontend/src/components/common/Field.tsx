import { useState } from "react";
import { TextInput, View, type TextInputProps } from "react-native";

import { radius, space, TOUCH, type } from "../../theme/tokens";
import { createStyles, useColors } from "../../theme/useTheme";
import { IconButton } from "./IconButton";
import { Txt } from "./Txt";

interface Props extends TextInputProps {
  label: string;
  error?: string;
  hint?: string;
  /** The label is only for screen readers. */
  bare?: boolean;
}

/** A password with a button to show it. */
export function PasswordField(props: Omit<Props, "secureTextEntry">) {
  const s = useStyles();
  const [shown, setShown] = useState(false);
  return (
    <View>
      <Field {...props} secureTextEntry={!shown} autoCapitalize="none" autoCorrect={false} style={{ paddingRight: TOUCH + space.s }} />
      <View style={s.eye}>
        <IconButton icon={shown ? "eye-off-outline" : "eye-outline"} label={shown ? "Hide password" : "Show password"} onPress={() => setShown(!shown)} />
      </View>
    </View>
  );
}

export function Field({ label, error, hint, bare = false, style, ...rest }: Props) {
  const s = useStyles();
  const colors = useColors();
  return (
    <View style={s.box}>
      {bare ? null : <Txt variant="label">{label}</Txt>}
      <TextInput
        accessibilityLabel={label}
        placeholderTextColor={colors.muted}
        style={[s.input, rest.multiline && s.multiline, !!error && s.invalid, style]}
        {...rest}
      />
      {error ? <FieldError>{error}</FieldError> : hint ? <Txt variant="small" tone="muted">{hint}</Txt> : null}
    </View>
  );
}

export function FieldError({ children }: { children: string }) {
  return (
    <Txt variant="small" tone="alert" accessibilityRole="alert">
      {children}
    </Txt>
  );
}

const useStyles = createStyles((c) => ({
  box: { gap: space.xs },
  input: { ...type.body, color: c.text, minHeight: TOUCH, borderWidth: 1, borderColor: c.border, borderRadius: radius.control, backgroundColor: c.surface, paddingHorizontal: space.m, paddingVertical: space.s },
  multiline: { minHeight: 96, textAlignVertical: "top" },
  eye: { position: "absolute", right: 0, top: 24 },
  invalid: { borderColor: c.alert },
}));
