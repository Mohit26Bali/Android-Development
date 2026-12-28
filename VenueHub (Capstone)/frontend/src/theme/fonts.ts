/**
 * fonts.ts: the font files the app loads at start.
 *
 * Layer:   theme
 * Used by: navigation/RootLayout.tsx, which passes this map to expo-font's `useFonts` and keeps the
 *          splash screen up until the fonts are ready
 * Why:     the keys are the font names used in typography.ts. The files are Manrope (titles) and Inter (everything
 *          else), the brand kit's pair, both under the SIL Open Font License, copied into assets/fonts.
 */
export const FONT_FILES = {
  Manrope_700Bold: require("../../assets/fonts/Manrope_700Bold.ttf"),
  Manrope_800ExtraBold: require("../../assets/fonts/Manrope_800ExtraBold.ttf"),
  Inter_400Regular: require("../../assets/fonts/Inter_400Regular.ttf"),
  Inter_500Medium: require("../../assets/fonts/Inter_500Medium.ttf"),
  Inter_600SemiBold: require("../../assets/fonts/Inter_600SemiBold.ttf"),
  Inter_700Bold: require("../../assets/fonts/Inter_700Bold.ttf"),
};
