// Shown when a list has nothing in it yet, so the screen never looks broken or blank.
// Say what is missing and, if possible, what to do about it.
//
//   <EmptyState icon="donations" title="No donations yet"
//               message="New donations will show up here." />
//   <EmptyState title="No reservations" message="Reserve a donation to see it here."
//               actionTitle="Browse donations" onAction={goToDiscover} />
import { StyleSheet, Text, View } from "react-native";

import { components, spacing, theme, typography } from "../../theme";
import { Button } from "../common/Button";
import { Icon } from "../common/Icon";
import { IconName } from "../common/icons/iconData";

interface EmptyStateProps {
  title: string;
  message?: string;
  icon?: IconName;
  actionTitle?: string; // both actionTitle and onAction are needed for the button to show
  onAction?: () => void;
}

export function EmptyState({ title, message, icon, actionTitle, onAction }: EmptyStateProps) {
  return (
    <View style={styles.container}>
      {icon ? <Icon name={icon} size={components.icon["2xl"]} /> : null}
      <Text style={styles.title}>{title}</Text>
      {message ? <Text style={styles.message}>{message}</Text> : null}
      {actionTitle && onAction ? <Button title={actionTitle} onPress={onAction} style={styles.button} /> : null}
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
    marginTop: spacing.sm,
  },
  message: {
    fontSize: typography.fontSize.base,
    lineHeight: typography.lineHeight.base,
    color: theme.colors.textSecondary,
    textAlign: "center",
  },
  button: {
    marginTop: spacing.md,
    alignSelf: "stretch",
  },
});
