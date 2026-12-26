/**
 * colors.ts: the colour palette (light theme).
 *
 * Layer:   theme (the bottom layer: pure values, imports nothing)
 * Used by: every component and screen that draws something (through `@/theme`)
 * Why:     one place for every colour, copied from the design system (tokens.json), so no screen
 *          ever writes a raw hex code. Change a colour here and the whole app follows.
 *
 * How to read the names:
 *   primary    petrol, for actions        accent   marigold, means "yours" and nothing else
 *   text / textMuted  body and secondary text
 *   borderControl     the border a person must see to use a control (3:1 contrast)
 *   success / warning / danger / info   always shown together with a word or icon, never colour alone
 */
export const colors = {
  primary: "#0B5563",
  primaryPressed: "#073F4A",
  onPrimary: "#FFFFFF",
  primaryTint: "#E0EEEF",
  secondary: "#17303A",
  onSecondary: "#FFFFFF",
  accent: "#F2A93B",
  onAccent: "#1F1600",
  background: "#F7F5F0",
  surface: "#FFFFFF",
  surfaceSunken: "#ECE9E1",
  text: "#14262C",
  textMuted: "#4C5E65",
  border: "#DBD7CC",
  borderControl: "#718287",
  focus: "#0B5563",
  success: "#17683A",
  successTint: "#E2F1E6",
  warning: "#7A4F00",
  warningTint: "#FBEFD3",
  danger: "#A8231C",
  dangerTint: "#FBE5E2",
  onDanger: "#FFFFFF",
  info: "#2A548F",
  infoTint: "#E5EDF8",
} as const;

export type ColorName = keyof typeof colors;
