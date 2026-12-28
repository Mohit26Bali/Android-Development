/**
 * colors.ts: the colour palette (light theme).
 *
 * Layer:   theme (the bottom layer: pure values, imports nothing)
 * Used by: every component and screen that draws something (through `@/theme`)
 * Why:     one place for every colour, copied from the design system (tokens.json), so no screen
 *          ever writes a raw hex code. Change a colour here and the whole app follows.
 *
 * How to read the names:
 *   primary    teal, for actions        accent   amber, means "yours" and nothing else
 *   text / textMuted  body and secondary text
 *   borderControl     the border a person must see to use a control (3:1 contrast)
 *   success / warning / danger / info   always shown together with a word or icon, never colour alone
 */
export const colors = {
  // Action: a deep teal, dark enough for white text on it (5.1 : 1). The bright Venue Teal (#20B8A5) is `highlight` below.
  primary: "#0E7C70",
  primaryPressed: "#0B665C",
  onPrimary: "#FFFFFF",
  primaryTint: "#EAF6F3",
  // Midnight Navy: the brand's dark. Headers, text, dark surfaces.
  secondary: "#142B3B",
  onSecondary: "#F6F4EE",
  // Venue Teal: highlights, "available" dots, icons ON navy. Never for words on a light background (2.3 : 1).
  highlight: "#20B8A5",
  // Amber: "yours / held / pending", and nothing else.
  accent: "#E5A443",
  onAccent: "#142B3B",
  // Warm Ivory ground, white cards, Mist for sunken things.
  background: "#F6F4EE",
  surface: "#FFFFFF",
  surfaceSunken: "#E8EFED",
  text: "#142B3B",
  textMuted: "#566679",
  border: "#D9E0DE",
  borderControl: "#6F8093",
  focus: "#0E7C70",
  success: "#12775F",
  successTint: "#E3F3EE",
  warning: "#8A5A00",
  warningTint: "#FCF1DC",
  danger: "#B94141",
  dangerTint: "#FBE9E9",
  onDanger: "#FFFFFF",
  info: "#2A548F",
  infoTint: "#E5EDF8",
} as const;

export type ColorName = keyof typeof colors;
