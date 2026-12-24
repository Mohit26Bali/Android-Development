import { StyleSheet } from "react-native";

import type { Theme } from "../../theme";

// Look shared by the cards on the payment screen
export function makeCardStyles(theme: Theme) {
  return StyleSheet.create({
    card: {
      backgroundColor: theme.surface,
      borderRadius: 14,
      padding: 16,
      marginBottom: 14,
      borderWidth: 1,
      borderColor: theme.border,
    },
    cardTitle: {
      fontSize: 13,
      fontWeight: "700",
      color: theme.textMuted,
      textTransform: "uppercase",
      letterSpacing: 0.6,
      marginBottom: 10,
    },
  });
}
