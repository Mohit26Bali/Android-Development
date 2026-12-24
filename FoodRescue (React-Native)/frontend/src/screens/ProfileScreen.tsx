// The user's account: who they are, and the way to log out. Layout only.
import { useNavigation } from "@react-navigation/native";
import { NativeStackNavigationProp } from "@react-navigation/native-stack";
import { Alert, ScrollView, StyleSheet, Text } from "react-native";

import { Button } from "../components/common/Button";
import { Card } from "../components/common/Card";
import { InfoRow } from "../components/common/InfoRow";
import { ProfileHeader } from "../components/profile/ProfileHeader";
import { useAuth } from "../context/AuthContext";
import { useProfile } from "../hooks/useProfile";
import { formatPhone } from "../utils/phone";
import { InlineMessage } from "../components/feedback/InlineMessage";
import { API_URL } from "../services/config";
import { AppStackParamList } from "../navigation/types";
import { spacing, theme, typography } from "../theme";
import { roleLabel } from "../utils/roles";
import { emailFromToken } from "../utils/token";

export function ProfileScreen() {
  const { session, signOut } = useAuth();
  const profile = useProfile();
  const navigation = useNavigation<NativeStackNavigationProp<AppStackParamList>>();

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
        <InfoRow label="Email" value={profile.data?.email ?? emailFromToken(session.token) ?? "Not available"} />
        <InfoRow label="Phone" value={profile.data ? formatPhone(profile.data.phone) : profile.error ? "Not available" : "Loading..."} />
        <InfoRow label="Address" value={profile.data ? profile.data.address : profile.error ? "Not available" : "Loading..."} />
        <InfoRow label="Account type" value={roleLabel(session.role)} />
        {session.organisationId !== null ? (
          <InfoRow label="Organisation" value={profile.data?.organisationName ?? `Organisation #${session.organisationId}`} />
        ) : null}
      </Card>
      {profile.error && !profile.data ? <InlineMessage kind="error" message={`Could not load your contact details. ${profile.error}`} /> : null}

      <Card onPress={() => navigation.navigate("Help")} accessibilityLabel="Help and food safety">
        <Text style={styles.helpTitle}>Help and food safety</Text>
        <Text style={styles.helpText}>How FoodRescue works, safe handling tips and common questions</Text>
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
  helpTitle: { fontSize: typography.fontSize.lg, fontWeight: typography.fontWeight.bold, color: theme.colors.textPrimary },
  helpText: { fontSize: typography.fontSize.md, color: theme.colors.textSecondary },
  server: { textAlign: "center", fontSize: typography.fontSize.xs, color: theme.colors.textSecondary },
});
