// Colours of the toast: a dark bar with white text for each kind.
import { brand, semantic, theme } from "../../theme";
import { ToastKind } from "../../context/toastStore";

export interface ToastColors {
  background: string;
  text: string;
}

const COLORS: Record<ToastKind, ToastColors> = {
  success: { background: brand.forestDark, text: "#FFFFFF" },
  error: { background: semantic.danger.dark, text: "#FFFFFF" },
  info: { background: theme.colors.textPrimary, text: "#FFFFFF" },
};

export const getToastColors = (kind: ToastKind): ToastColors => COLORS[kind];
