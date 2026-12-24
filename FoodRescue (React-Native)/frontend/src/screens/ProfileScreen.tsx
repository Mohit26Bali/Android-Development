// The user's account: who they are, and the way to log out. Layout only.
import { Alert, ScrollView, StyleSheet, Text } from "react-native";

import { Button } from "../components/common/Button";
import { Card } from "../components/common/Card";
import { InfoRow } from "../components/common/InfoRow";
import { ProfileHeader } from "../components/profile/ProfileHeader";
import { useAuth } from "../context/AuthContext";
import { useOrganisationName } from "../hooks/useOrganisationName";
import { API_URL } from "../services/config";
import { spacing, theme, typography } from "../theme";
import { roleLabel } from "../utils/roles";
import { emailFromToken } from "../utils/token";

export function ProfileScreen() {
  const { session, signOut } = useAuth();
  const organisationName = useOrganisationName(session?.organisationId ?? null);

  if (!session) return null; // cannot happen on this screen, but keeps the types honest

  // Ask first: a stray tap should not throw the user out
  const confirmLogOut = () =>
    Alert.alert("Log out?", "You will need to log in again to use FoodRescue.", [
      { text: "Cancel", style: "cancel" },
      { text: "Log out", style: "destructive", onPress: () => void signOut() },
    ]);

  return (
    <ScrollView style={styles.screen} contentContainerStyle={styles.content}>
      <ProfileHeader name={session.name} roleText={roleLabel(session.role)} />

      <Card>
        <InfoRow label="Email" value={emailFromToken(session.token) ?? "Not available"} />
        <InfoRow label="Account type" value={roleLabel(session.role)} />
        {session.organisationId !== null ? (
          <InfoRow label="Organisation" value={organisationName ?? `Organisation #${session.organisationId}`} />
        ) : null}
      </Card>

      <Button title="Log out" variant="secondary" onPress={confirmLogOut} />

      {/* Handy during the demo: shows which backend the app is talking to */}
      <Text style={styles.server}>Server: {API_URL}</Text>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: theme.colors.background },
  content: { padding: spacing.base, gap: spacing.base },
  server: { textAlign: "center", fontSize: typography.fontSize.xs, color: theme.colors.textSecondary },
});
