/**
 * ContactScreen.tsx: sign-up step 2 of 3, phone and address (layout only).
 *
 * Layer:   screen
 * Uses:    hooks/useContactStep (fields, checks, saving), store (sign out), components, expo-router (go to step 3)
 * Used by: app/(onboarding)/contact.tsx, the route "/contact"
 * Why:     the person is already signed in here, but sign-up is not finished, so navigation shows only the
 *          onboarding screens. "Sign out" is offered in case they want to leave and use another account.
 */
import { useRouter } from "expo-router";
import { StyleSheet, Text, View } from "react-native";

import { Button } from "@/components/common/Button";
import { ScreenContainer } from "@/components/common/ScreenContainer";
import { StatusBanner } from "@/components/common/StatusBanner";
import { StepIndicator } from "@/components/common/StepIndicator";
import { TextField } from "@/components/common/TextField";
import { TextLink } from "@/components/common/TextLink";
import { useContactStep } from "@/hooks/useContactStep";
import { useAuth } from "@/store";
import { colors, space, type } from "@/theme";

export function ContactScreen() {
  const router = useRouter();
  const { signOut } = useAuth();
  const form = useContactStep(() => router.push("/interests"));

  return (
    <ScreenContainer>
      <View style={styles.header}>
        <StepIndicator current={2} />
        <Text style={styles.title}>How can we reach you?</Text>
        <Text style={styles.subtitle}>Your phone number and address stay on your profile. Indian mobile numbers only for now.</Text>
      </View>

      <TextField
        label="Phone number"
        prefix="+91"
        value={form.values.phone}
        onChangeText={(text) => form.setField("phone", text)}
        error={form.errors.phone}
        keyboardType="phone-pad"
        autoComplete="tel"
        returnKeyType="next"
      />
      <TextField
        label="House number and street"
        value={form.values.addressLine}
        onChangeText={(text) => form.setField("addressLine", text)}
        error={form.errors.addressLine}
        autoCapitalize="words"
        autoComplete="street-address"
        returnKeyType="next"
      />
      <TextField
        label="City"
        value={form.values.city}
        onChangeText={(text) => form.setField("city", text)}
        error={form.errors.city}
        autoCapitalize="words"
        returnKeyType="next"
      />
      <TextField
        label="PIN code"
        value={form.values.pinCode}
        onChangeText={(text) => form.setField("pinCode", text)}
        error={form.errors.pinCode}
        keyboardType="number-pad"
        maxLength={6}
        autoComplete="postal-code"
        returnKeyType="done"
        onSubmitEditing={form.submit}
      />

      {form.formError ? <StatusBanner tone="danger" message={form.formError} /> : null}

      <Button label="Continue" onPress={form.submit} loading={form.submitting} />
      <TextLink label="Sign out" onPress={signOut} disabled={form.submitting} />
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  header: { gap: space[2], marginTop: space[4], marginBottom: space[2] },
  title: { ...type.display, color: colors.text, marginTop: space[3] },
  subtitle: { ...type.body, color: colors.textMuted },
});
