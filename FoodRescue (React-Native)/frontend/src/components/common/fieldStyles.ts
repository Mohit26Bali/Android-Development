// Colours for the text field. Kept in a small file of their own so the colour rules can be tested.
import { semantic, theme } from "../../theme";

const c = theme.colors;

// Both come from the theme now (its pale greys were darkened after the design audit):
//  - BORDER:      3.4 or more against white and the screen background (a visible control needs 3)
//  - PLACEHOLDER: 4.9 or more against white (text needs 4.5)
export const FIELD_BORDER = c.inputBorder;
export const FIELD_PLACEHOLDER = c.inputPlaceholder;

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
