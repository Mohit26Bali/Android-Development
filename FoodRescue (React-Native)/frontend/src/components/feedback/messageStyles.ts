// Colours for the inline message box (errors, success notes, information).
// Always shown with words, never colour alone. Each pair is tested for readable contrast.
import { semantic } from "../../theme";

export type MessageKind = "error" | "success" | "info";

export interface MessageColors {
  background: string;
  text: string;
  border: string; // the coloured bar on the left edge
}

const MAP = {
  error: semantic.danger,
  success: semantic.success,
  info: semantic.info,
};

export function getMessageColors(kind: MessageKind): MessageColors {
  const m = MAP[kind];
  return { background: m.surface, text: m.text, border: m.main };
}
