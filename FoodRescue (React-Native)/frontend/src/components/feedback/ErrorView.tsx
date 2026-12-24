// Shown instead of a screen's content when loading failed, with a "Try again" button.
// `message` comes from the backend or from ApiError, so it is already readable.
//
//   if (error) return <ErrorView message={error} onRetry={reload} />;
import { StyleSheet, Text, View } from "react-native";

import { spacing, theme, typography } from "../../theme";
import { Button } from "../common/Button";

interface ErrorViewProps {
  message: string;
  onRetry?: () => void; // leave out when retrying makes no sense
}

export function ErrorView({ message, onRetry }: ErrorViewProps) {
  return (
    <View style={styles.container} accessibilityRole="alert">
      <Text style={styles.title}>Something went wrong</Text>
      <Text style={styles.message}>{message}</Text>
      {onRetry ? <Button title="Try again" variant="secondary" onPress={onRetry} style={styles.button} /> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    padding: spacing.xl,
    gap: spacing.sm,
  },
  title: {
    fontSize: typography.fontSize.lg,
    fontWeight: typography.fontWeight.bold,
    color: theme.colors.textPrimary,
    textAlign: "center",
  },
  message: {
    fontSize: typography.fontSize.base,
    lineHeight: typography.lineHeight.base,
    color: theme.colors.textSecondary,
    textAlign: "center",
  },
  button: {
    marginTop: spacing.md,
    alignSelf: "stretch", // full-width so it is easy to tap
  },
});
