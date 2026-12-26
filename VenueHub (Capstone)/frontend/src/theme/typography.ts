/**
 * typography.ts: the text styles.
 *
 * Layer:   theme (pure values)
 * Used by: Text styles in components and screens, for example `...type.title`
 * Why:     headings use Bricolage Grotesque and everything else IBM Plex Sans, as the design system
 *          says. The font names must match the keys loaded in fonts.ts, or the text falls back to the
 *          system font.
 * Note:    never set a size below 12, and let text grow with the phone's font setting.
 */
export const type = {
  display: { fontFamily: "BricolageGrotesque_700Bold", fontSize: 32, lineHeight: 38, letterSpacing: -0.5 },
  title: { fontFamily: "BricolageGrotesque_700Bold", fontSize: 24, lineHeight: 30, letterSpacing: -0.3 },
  heading: { fontFamily: "BricolageGrotesque_600SemiBold", fontSize: 20, lineHeight: 26, letterSpacing: -0.2 },
  subtitle: { fontFamily: "IBMPlexSans_600SemiBold", fontSize: 16, lineHeight: 22, letterSpacing: 0 },
  body: { fontFamily: "IBMPlexSans_400Regular", fontSize: 16, lineHeight: 24, letterSpacing: 0 },
  bodySmall: { fontFamily: "IBMPlexSans_400Regular", fontSize: 14, lineHeight: 20, letterSpacing: 0 },
  caption: { fontFamily: "IBMPlexSans_500Medium", fontSize: 12, lineHeight: 16, letterSpacing: 0.2 },
  button: { fontFamily: "IBMPlexSans_600SemiBold", fontSize: 16, lineHeight: 20, letterSpacing: 0.1 },
  label: { fontFamily: "IBMPlexSans_600SemiBold", fontSize: 14, lineHeight: 18, letterSpacing: 0.1 },
  time: { fontFamily: "IBMPlexSans_600SemiBold", fontSize: 16, lineHeight: 20, letterSpacing: 0 },
  nav: { fontFamily: "IBMPlexSans_600SemiBold", fontSize: 12, lineHeight: 16, letterSpacing: 0.2 },
  overline: { fontFamily: "IBMPlexSans_700Bold", fontSize: 12, lineHeight: 16, letterSpacing: 1 },
} as const;
