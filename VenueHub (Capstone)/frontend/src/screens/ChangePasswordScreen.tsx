/**
 * ChangePasswordScreen.tsx: change your password (layout only).
 *
 * Layer:   screen
 * Uses:    hooks/useChangePassword, components (TextField, PasswordStrength, Button, StatusBanner, BackButton, ScreenContainer),
 *          expo-router (back)
 * Used by: app/(app)/profile/password.tsx, the route "/profile/password"; opened from the Account tab
 * Why:     the current password proves it is really you at the phone; the new one is typed twice and judged by the same
 *          strength list as at sign-up. After a change the boxes empty and a green line says so. The password is never shown
 *          unless the person taps Show, and is never stored by the app.
 */
import { useRouter } from "expo-router";
import { StyleSheet, Text, View } from "react-native";

import { PasswordStrength } from "@/components/auth/PasswordStrength";
import { BackButton } from "@/components/common/BackButton";
import { Button } from "@/components/common/Button";
import { ScreenContainer } from "@/components/common/ScreenContainer";
import { StatusBanner } from "@/components/common/StatusBanner";
import { TextField } from "@/components/common/TextField";
import { useChangePassword } from "@/hooks/useChangePassword";
import { colors, space, type } from "@/theme";

export function ChangePasswordScreen() {
  const router = useRouter();
  const form = useChangePassword();

  return (
    <ScreenContainer>
      <BackButton onPress={() => router.back()} />
      <View style={styles.header}>
        <Text style={styles.title}>Change password</Text>
        <Text style={styles.subtitle}>Enter your current password, then choose a new one.</Text>
      </View>
      {form.changed ? <StatusBanner tone="success" message="Your password was changed." /> : null}
      <TextField label="Current password" value={form.values.currentPassword} onChangeText={(t) => form.setField("currentPassword", t)} error={form.errors.currentPassword} secure autoComplete="current-password" />
      <TextField label="New password" value={form.values.newPassword} onChangeText={(t) => form.setField("newPassword", t)} error={form.errors.newPassword} secure autoComplete="new-password" />
      <PasswordStrength password={form.values.newPassword} />
      <TextField label="New password again" value={form.values.confirmPassword} onChangeText={(t) => form.setField("confirmPassword", t)} error={form.errors.confirmPassword} secure autoComplete="new-password" />
      {form.formError ? <StatusBanner tone="danger" message={form.formError} /> : null}
      <Button label="Change password" onPress={() => void form.submit()} loading={form.submitting} />
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  header: { gap: space[1] },
  title: { ...type.display, color: colors.text },
  subtitle: { ...type.body, color: colors.textMuted },
});
