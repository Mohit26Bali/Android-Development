import { createContext, useContext } from "react";
import {
  Text as RNText,
  TextInput as RNTextInput,
  type TextInputProps,
  type TextProps,
} from "react-native";

import { useTheme } from "../theme";

// Drop-in replacements for React Native's Text and TextInput.
// Plain RN text is always black, which cannot be read in dark mode. These
// start from the theme's text colour. Any colour a screen sets itself still
// wins, because the screen's style comes last.

// A Text inside another Text should keep the outer text's colour
const InsideText = createContext(false);

export function Text({ style, ...props }: TextProps) {
  const theme = useTheme();
  const nested = useContext(InsideText);

  return (
    <InsideText.Provider value={true}>
      <RNText style={nested ? style : [{ color: theme.text }, style]} {...props} />
    </InsideText.Provider>
  );
}

export function TextInput({ style, placeholderTextColor, ...props }: TextInputProps) {
  const theme = useTheme();

  return (
    <RNTextInput
      style={[{ color: theme.text }, style]}
      placeholderTextColor={placeholderTextColor ?? theme.textMuted}
      keyboardAppearance={theme.dark ? "dark" : "light"}
      {...props}
    />
  );
}
