/**
 * AccountScreen.tsx: the Account tab: who you are, your details and interests, and Sign out (layout only).
 *
 * Layer:   screen
 * Uses:    hooks/useProfile (loads the details), store (sign out), components, utils/usageOptions (the words for the
 *          interests)
 * Used by: app/(app)/(tabs)/account.tsx, the route "/account"
 * Why:     the details come fresh from the backend each time the tab opens. Editing (name, phone, address, password)
 *          is added to this screen later; Sign out lives here, where people expect it.
 */
import { ScrollView, StyleSheet, Text, View } from "react-native";

import { Button } from "@/components/common/Button";
import { Chip } from "@/components/common/Chip";
import { EmptyState } from "@/components/common/EmptyState";
import { InfoRow } from "@/components/common/InfoRow";
import { ScreenFrame } from "@/components/common/ScreenFrame";
import { FacilitySkeleton } from "@/components/facility/FacilitySkeleton";
import { useProfile } from "@/hooks/useProfile";
import { useAuth } from "@/store";
import { colors, radius, space, type } from "@/theme";
import { USAGE_OPTIONS } from "@/utils/usageOptions";

export function AccountScreen() {
  const { signOut } = useAuth();
  const { data: profile, loading, error, reload } = useProfile();

  function renderDetails() {
    if (loading) return <FacilitySkeleton />;
    if (error || !profile) return <EmptyState illustration="meeting-room" title="We could not load your details" message={error ?? "Please try again."} actionLabel="Try again" onAction={reload} />;
    const interests = USAGE_OPTIONS.filter((option) => profile.interests.includes(option.type));
    return (
      <View style={styles.card}>
        <View style={styles.nameBlock}>
          <Text style={styles.name}>{profile.name}</Text>
          <Chip label={profile.role === "ADMIN" ? "Administrator" : "Member"} tone="primary" />
        </View>
        <InfoRow label="Email" value={profile.email} />
        <InfoRow label="Phone" value={profile.phone ?? "Not added"} />
        <InfoRow label="Address" value={profile.address ?? "Not added"} />
        <View style={styles.interests}>
          <Text style={styles.interestsLabel}>You use VenueHub for</Text>
          {interests.length > 0 ? (
            <View style={styles.chips}>
              {interests.map((option) => (
                <Chip key={option.type} label={option.title} />
              ))}
            </View>
          ) : (
            <Text style={styles.none}>Nothing chosen yet</Text>
          )}
        </View>
      </View>
    );
  }

  return (
    <ScreenFrame>
      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        <Text style={styles.title}>Account</Text>
        {renderDetails()}
        <Button label="Sign out" variant="secondary" onPress={signOut} />
      </ScrollView>
    </ScreenFrame>
  );
}

const styles = StyleSheet.create({
  content: { padding: space[4], paddingBottom: space[6], gap: space[4] },
  title: { ...type.display, color: colors.text, marginTop: space[3] },
  card: { gap: space[4], padding: space[4], borderRadius: radius.lg, borderWidth: 1, borderColor: colors.border, backgroundColor: colors.surface },
  nameBlock: { gap: space[2] },
  name: { ...type.title, color: colors.text },
  interests: { gap: space[2] },
  interestsLabel: { ...type.caption, color: colors.textMuted },
  chips: { flexDirection: "row", flexWrap: "wrap", gap: space[2] },
  none: { ...type.body, color: colors.textMuted },
});
