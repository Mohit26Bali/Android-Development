// Shown while a screen is loading its data for the first time.
//
//   if (loading) return <LoadingView message="Loading donations..." />;
import { ActivityIndicator, StyleSheet, Text, View } from "react-native";

import { spacing, theme, typography } from "../../theme";

interface LoadingViewProps {
  message?: string;
}

export function LoadingView({ message = "Loading..." }: LoadingViewProps) {
  return (
    <View style={styles.container} accessible accessibilityLabel={message} accessibilityLiveRegion="polite">
      <ActivityIndicator size="large" color={theme.colors.primary} />
      <Text style={styles.text}>{message}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    padding: spacing.xl,
    gap: spacing.md,
  },
  text: {
    fontSize: typography.fontSize.md,
    color: theme.colors.textSecondary,
  },
});
