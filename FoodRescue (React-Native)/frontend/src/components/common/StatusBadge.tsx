// Small label showing where a donation or reservation is in its life:
// Available (green), Reserved (orange), Completed (blue). Always a word plus a colour.
//
//   <StatusBadge status={donation.status} />
import { StyleSheet, Text, View } from "react-native";

import { radius, spacing, typography } from "../../theme";
import { getStatusStyle, StatusKey } from "./statusStyles";

interface StatusBadgeProps {
  status: StatusKey;
}

export function StatusBadge({ status }: StatusBadgeProps) {
  const style = getStatusStyle(status);

  return (
    <View
      style={[styles.badge, { backgroundColor: style.background, borderColor: style.border }]}
      accessible
      accessibilityLabel={`Status: ${style.label}`}
    >
      <View style={[styles.dot, { backgroundColor: style.dot }]} />
      <Text style={[styles.text, { color: style.foreground }]}>{style.label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  badge: {
    flexDirection: "row",
    alignItems: "center",
    alignSelf: "flex-start", // only as wide as its content, not stretched across the card
    gap: spacing.xs + 2,
    paddingHorizontal: spacing.sm + 2,
    paddingVertical: spacing.xs,
    borderRadius: radius.pill,
    borderWidth: 1,
  },
  dot: {
    width: 8,
    height: 8,
    borderRadius: radius.pill,
  },
  text: {
    fontSize: typography.fontSize.sm,
    fontWeight: typography.fontWeight.semibold,
  },
});
