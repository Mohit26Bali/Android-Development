/**
 * typography.ts: the text styles.
 *
 * Layer:   theme (pure values)
 * Used by: Text styles in components and screens, for example `...type.title`
 * Why:     headings use Manrope (the brand kit's display face) and everything else Inter, as the brand kit
 *          says. The font names must match the keys loaded in fonts.ts, or the text falls back to the
 *          system font.
 * Note:    never set a size below 12, and let text grow with the phone's font setting.
 */
export const type = {
  display: { fontFamily: "Manrope_800ExtraBold", fontSize: 32, lineHeight: 38, letterSpacing: -0.5 },
  title: { fontFamily: "Manrope_800ExtraBold", fontSize: 24, lineHeight: 30, letterSpacing: -0.3 },
  heading: { fontFamily: "Manrope_700Bold", fontSize: 20, lineHeight: 26, letterSpacing: -0.2 },
  subtitle: { fontFamily: "Inter_600SemiBold", fontSize: 16, lineHeight: 22, letterSpacing: 0 },
  body: { fontFamily: "Inter_400Regular", fontSize: 16, lineHeight: 24, letterSpacing: 0 },
  bodySmall: { fontFamily: "Inter_400Regular", fontSize: 14, lineHeight: 20, letterSpacing: 0 },
  caption: { fontFamily: "Inter_500Medium", fontSize: 12, lineHeight: 16, letterSpacing: 0.2 },
  button: { fontFamily: "Inter_600SemiBold", fontSize: 16, lineHeight: 20, letterSpacing: 0.1 },
  label: { fontFamily: "Inter_600SemiBold", fontSize: 14, lineHeight: 18, letterSpacing: 0.1 },
  time: { fontFamily: "Inter_600SemiBold", fontSize: 16, lineHeight: 20, letterSpacing: 0 },
  nav: { fontFamily: "Inter_600SemiBold", fontSize: 12, lineHeight: 16, letterSpacing: 0.2 },
  overline: { fontFamily: "Inter_700Bold", fontSize: 12, lineHeight: 16, letterSpacing: 1 },
} as const;
