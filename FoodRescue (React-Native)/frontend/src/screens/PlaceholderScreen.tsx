// A stand-in used while a real screen has not been built yet.
// Each real screen replaces one of these, one step at a time.
import { StyleSheet, Text, View } from "react-native";

import { spacing, theme, typography } from "../theme";

export function makePlaceholder(title: string, note: string) {
  return function PlaceholderScreen() {
    return (
      <View style={styles.container}>
        <Text style={styles.title}>{title}</Text>
        <Text style={styles.note}>{note}</Text>
      </View>
    );
  };
}

const styles = StyleSheet.create({
  container: { flex: 1, alignItems: "center", justifyContent: "center", padding: spacing.xl, gap: spacing.sm, backgroundColor: theme.colors.background },
  title: { fontSize: typography.fontSize.xl, fontWeight: typography.fontWeight.bold, color: theme.colors.textPrimary },
  note: { fontSize: typography.fontSize.base, color: theme.colors.textSecondary, textAlign: "center" },
});
