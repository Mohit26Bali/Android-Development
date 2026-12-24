// Colours for the filter chip. In its own file so the contrast can be tested.
import { theme } from "../../theme";
import { FIELD_BORDER } from "./fieldStyles";

const c = theme.colors;

export interface ChipColors {
  background: string;
  text: string;
  border: string;
}

// Selected = filled green with white text (like the primary button); not selected = white with an outline.
export function getChipColors(selected: boolean, pressed: boolean): ChipColors {
  if (selected) {
    return { background: pressed ? c.primaryHover : c.primary, text: c.onPrimary, border: c.primary };
  }
  return { background: pressed ? c.primarySubtle : c.surface, text: c.textPrimary, border: FIELD_BORDER };
}
