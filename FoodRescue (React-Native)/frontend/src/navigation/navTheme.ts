// Gives React Navigation the brand colours (headers, backgrounds, borders).
import { DefaultTheme, Theme } from "@react-navigation/native";

import { theme } from "../theme";

const c = theme.colors;

export const navTheme: Theme = {
  ...DefaultTheme,
  colors: {
    ...DefaultTheme.colors,
    primary: c.primary,
    background: c.background,
    card: c.headerBackground,
    text: c.textPrimary,
    border: c.border,
    notification: c.secondary,
  },
};
