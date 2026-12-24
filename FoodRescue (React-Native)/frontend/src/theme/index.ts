// PHASE 1: one import point for the design tokens.
//
// theme.ts (from the brand assets) holds the colours, spacing, radius and so on.
// Screens import from "../theme" and use `theme.colors.primary` for the light theme.
// To add a dark theme later, change `theme` here (or use getTheme("dark")).
export * from "./theme";
export { lightTheme as theme } from "./theme";
