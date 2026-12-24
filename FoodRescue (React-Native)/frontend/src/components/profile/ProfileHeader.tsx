// Round badge with the user's initials, then their name and role.
import { StyleSheet, Text, View } from "react-native";

import { brand, spacing, theme, typography } from "../../theme";
import { initialsOf } from "../../utils/text";

interface ProfileHeaderProps {
  name: string;
  roleText: string;
}

export function ProfileHeader({ name, roleText }: ProfileHeaderProps) {
  return (
    <View style={styles.container} accessible accessibilityLabel={`${name}, ${roleText}`}>
      <View style={styles.avatar}>
        <Text style={styles.initials}>{initialsOf(name)}</Text>
      </View>
      <Text style={styles.name}>{name}</Text>
      <Text style={styles.role}>{roleText}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { alignItems: "center", gap: spacing.xs, paddingVertical: spacing.base },
  avatar: { width: 80, height: 80, borderRadius: 40, backgroundColor: theme.colors.primarySoft, alignItems: "center", justifyContent: "center", marginBottom: spacing.sm },
  initials: { fontSize: typography.fontSize["2xl"], fontWeight: typography.fontWeight.bold, color: brand.forestDark },
  name: { fontSize: typography.fontSize.xl, fontWeight: typography.fontWeight.bold, color: theme.colors.textPrimary, textAlign: "center" },
  role: { fontSize: typography.fontSize.md, color: theme.colors.textSecondary },
});
