// Colours and wording for donation and reservation statuses.
// The badge always shows the WORD as well as the colour, because colour alone is not
// enough for people who cannot tell the colours apart (the theme notes say the same).
import { theme } from "../../theme";

// The same three words are used for donations and for reservations.
export type StatusKey = "AVAILABLE" | "RESERVED" | "COMPLETED";

export interface StatusStyle {
  label: string; // text shown on the badge
  background: string;
  foreground: string; // text colour
  border: string;
  dot: string; // small coloured circle before the text
}

const s = theme.colors.status;

const STYLES: Record<StatusKey, StatusStyle> = {
  AVAILABLE: { label: "Available", ...s.available },
  RESERVED: { label: "Reserved", ...s.reserved },
  COMPLETED: { label: "Completed", ...s.completed },
};

export function getStatusStyle(status: StatusKey): StatusStyle {
  return STYLES[status];
}
