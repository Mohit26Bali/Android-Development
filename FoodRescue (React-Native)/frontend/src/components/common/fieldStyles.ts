// Colours for the text field. Kept in a small file of their own so the colour rules can be tested.
import { semantic, theme } from "../../theme";

const c = theme.colors;

// Chosen on purpose, because the theme's own greys are a little too pale for an input:
//  - BORDER:      3.4 contrast against the screen background (the minimum for a visible control is 3)
//  - PLACEHOLDER: 4.85 contrast against white (the minimum for text is 4.5)
export const FIELD_BORDER = "#7F8E85";
export const FIELD_PLACEHOLDER = "#66756D";

export const FIELD_BACKGROUND = c.inputBackground; // white
export const FIELD_DISABLED_BACKGROUND = c.inputDisabled;
export const FIELD_TEXT = c.inputText;
export const FIELD_LABEL = c.textSecondary;
export const FIELD_ERROR = semantic.danger.main;

// The border says what state the field is in. Error wins over focus, so a wrong field stays red.
export function getBorderColor(focused: boolean, hasError: boolean): string {
  if (hasError) return FIELD_ERROR;
  if (focused) return c.inputBorderFocused; // green
  return FIELD_BORDER;
}
