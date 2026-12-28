/**
 * EditProfileScreen.tsx: change your name, phone, address, and what you use VenueHub for (layout only).
 *
 * Layer:   screen
 * Uses:    hooks/useEditProfile, components (TextField, OptionCard, InfoRow, Button, StatusBanner, BackButton, EmptyState,
 *          RowSkeleton, ScreenContainer), utils/usageOptions (the six choices), expo-router (back)
 * Used by: app/(app)/profile/edit.tsx, the route "/profile/edit"; opened from the Account tab
 * Why:     one form, one Save. The email is shown but cannot be changed (it is the sign-in name), and a sentence says so.
 *          The phone and address are checked the same way as at sign-up (an Indian 10-digit number, an address that looks
 *          real, a six-digit PIN). Choosing nothing for "what you use VenueHub for" is fine: it only orders the facility list.
 *          Saving returns to Account, which shows the new details.
 */
import { useRouter } from "expo-router";
import { StyleSheet, Text, View } from "react-native";

import { OptionCard } from "@/components/auth/OptionCard";
import { BackButton } from "@/components/common/BackButton";
import { Button } from "@/components/common/Button";
import { EmptyState } from "@/components/common/EmptyState";
import { InfoRow } from "@/components/common/InfoRow";
import { ScreenContainer } from "@/components/common/ScreenContainer";
import { StatusBanner } from "@/components/common/StatusBanner";
import { TextField } from "@/components/common/TextField";
import { RowSkeleton } from "@/components/common/RowSkeleton";
import { useEditProfile } from "@/hooks/useEditProfile";
import { colors, space, type } from "@/theme";
import { USAGE_OPTIONS } from "@/utils/usageOptions";

export function EditProfileScreen() {
  const router = useRouter();
  const form = useEditProfile(() => router.back());

  if (form.loading) return <ScreenContainer><RowSkeleton /></ScreenContainer>;
  if (form.loadError) {
    return <ScreenContainer><EmptyState illustration="offline" title="We could not load your details" message={form.loadError} actionLabel="Go back" onAction={() => router.back()} /></ScreenContainer>;
  }

  return (
    <ScreenContainer>
      <BackButton onPress={() => router.back()} />
      <Text style={styles.title}>Edit profile</Text>

      <TextField label="Name" value={form.values.name} onChangeText={(t) => form.setField("name", t)} error={form.errors.name} autoCapitalize="words" autoComplete="name" maxLength={100} />
      <View>
        <InfoRow label="Email" value={form.email} />
        <Text style={styles.hint}>Your email is your sign-in name, so it cannot be changed here.</Text>
      </View>
      <TextField label="Phone number" prefix="+91" value={form.values.phone} onChangeText={(t) => form.setField("phone", t)} error={form.errors.phone} keyboardType="phone-pad" autoComplete="tel" />
      <TextField label="House number and street" value={form.values.addressLine} onChangeText={(t) => form.setField("addressLine", t)} error={form.errors.addressLine} autoCapitalize="words" autoComplete="street-address" />
      <TextField label="City" value={form.values.city} onChangeText={(t) => form.setField("city", t)} error={form.errors.city} autoCapitalize="words" />
      <TextField label="PIN code" value={form.values.pinCode} onChangeText={(t) => form.setField("pinCode", t)} error={form.errors.pinCode} keyboardType="number-pad" maxLength={6} />

      <View style={styles.interests}>
        <Text style={styles.heading}>What you use VenueHub for</Text>
        {USAGE_OPTIONS.map((option) => (
          <OptionCard key={option.type} title={option.title} hint={option.hint} selected={form.interests.includes(option.type)} onPress={() => form.toggleInterest(option.type)} />
        ))}
      </View>

      {form.formError ? <StatusBanner tone="danger" message={form.formError} /> : null}
      <Button label="Save changes" onPress={() => void form.submit()} loading={form.submitting} />
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  title: { ...type.display, color: colors.text },
  hint: { ...type.bodySmall, color: colors.textMuted, marginTop: space[1] },
  heading: { ...type.heading, color: colors.text },
  interests: { gap: space[3] },
});
