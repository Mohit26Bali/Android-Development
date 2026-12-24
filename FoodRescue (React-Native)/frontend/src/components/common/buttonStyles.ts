// Colours for each button look. Kept separate from Button.tsx so the colour rules can be
// tested on their own (every text/background pair must be readable: contrast of 4.5 or more).
import { semantic, theme } from "../../theme";

export type ButtonVariant = "primary" | "secondary" | "danger" | "ghost";

export interface ButtonColors {
  background: string;
  text: string;
  border: string;
}

const c = theme.colors;

// Rules of the app: ONE green "primary" button per screen for the main action.
// "secondary" is an outlined green button, "ghost" is plain text, "danger" is for
// destructive actions. Orange is never a button fill (white text on it is too faint).
export function getButtonColors(variant: ButtonVariant, pressed: boolean): ButtonColors {
  switch (variant) {
    case "primary":
      return { background: pressed ? c.primaryHover : c.primary, text: c.onPrimary, border: pressed ? c.primaryHover : c.primary };
    case "danger":
      return { background: pressed ? semantic.danger.dark : c.danger, text: "#FFFFFF", border: pressed ? semantic.danger.dark : c.danger };
    case "secondary":
      return { background: pressed ? c.primarySoft : c.surface, text: c.primary, border: c.primary };
    case "ghost":
      return { background: pressed ? c.primarySubtle : "transparent", text: c.primary, border: "transparent" };
  }
}
