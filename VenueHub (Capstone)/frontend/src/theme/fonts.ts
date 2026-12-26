/**
 * fonts.ts: the font files the app loads at start.
 *
 * Layer:   theme
 * Used by: navigation/RootLayout.tsx, which passes this map to expo-font's `useFonts` and keeps the
 *          splash screen up until the fonts are ready
 * Why:     the keys are the font names used in typography.ts. The files are the design system's fonts
 *          (SIL Open Font License), copied into assets/fonts.
 */
export const FONT_FILES = {
  BricolageGrotesque_600SemiBold: require("../../assets/fonts/BricolageGrotesque_600SemiBold.ttf"),
  BricolageGrotesque_700Bold: require("../../assets/fonts/BricolageGrotesque_700Bold.ttf"),
  IBMPlexSans_400Regular: require("../../assets/fonts/IBMPlexSans_400Regular.ttf"),
  IBMPlexSans_500Medium: require("../../assets/fonts/IBMPlexSans_500Medium.ttf"),
  IBMPlexSans_600SemiBold: require("../../assets/fonts/IBMPlexSans_600SemiBold.ttf"),
  IBMPlexSans_700Bold: require("../../assets/fonts/IBMPlexSans_700Bold.ttf"),
};
