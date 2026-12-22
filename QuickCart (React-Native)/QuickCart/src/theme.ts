import { useColorScheme } from "react-native";

// One place for every colour, so the whole app can switch between light and
// dark mode. Screens call useTheme() and use these names instead of hex codes.
export type Theme = {
  dark: boolean;
  bg: string; // behind everything
  surface: string; // cards, header, inputs
  surfaceAlt: string; // a slightly different card colour
  primary: string; // main teal
  primaryDark: string;
  primarySoft: string; // light teal fill (chips, soft cards)
  onPrimary: string; // text on a teal button
  text: string;
  textMuted: string;
  border: string;
  danger: string;
  success: string;
  warning: string;
  overlay: string;
};

export const lightTheme: Theme = {
  dark: false,
  bg: "#f5f5f5",
  surface: "#ffffff",
  surfaceAlt: "#e0f2f1",
  primary: "#00796b",
  primaryDark: "#00695c",
  primarySoft: "#e0f2f1",
  onPrimary: "#ffffff",
  text: "#1f2933",
  textMuted: "#66737f",
  border: "#e0e0e0",
  danger: "#c62828",
  success: "#2e7d32",
  warning: "#b85400",
  overlay: "rgba(0,0,0,0.45)",
};

export const darkTheme: Theme = {
  dark: true,
  bg: "#10161a",
  surface: "#1b2328",
  surfaceAlt: "#223038",
  primary: "#00796b",
  primaryDark: "#4db6ac",
  primarySoft: "#1d3a38",
  onPrimary: "#ffffff",
  text: "#e8eef1",
  textMuted: "#9aa8b1",
  border: "#2e3a41",
  danger: "#ef5350",
  success: "#66bb6a",
  warning: "#ffa726",
  overlay: "rgba(0,0,0,0.65)",
};

// Follows the phone's light / dark setting
export function useTheme(): Theme {
  return useColorScheme() === "dark" ? darkTheme : lightTheme;
}
