/**
 * SignUpScreen.tsx: sign-up step 1 of 3, the account (layout only).
 *
 * Layer:   screen
 * Uses:    hooks/useSignUp (fields, checks, creating the account), components (StepIndicator, TextField,
 *          PasswordStrength, Button, TextLink, StatusBanner, ScreenContainer), expo-router (back to sign-in)
 * Used by: app/(auth)/sign-up.tsx, the route "/sign-up"
 * Why:     only the basics are asked here (name, email, password) so the first step is quick. When the account
 *          is made the person is signed in, and navigation carries them on to step 2.
 */
import { useRouter } from "expo-router";
import { StyleSheet, Text, View } from "react-native";

import { PasswordStrength } from "@/components/auth/PasswordStrength";
import { Button } from "@/components/common/Button";
import { ScreenContainer } from "@/components/common/ScreenContainer";
import { StatusBanner } from "@/components/common/StatusBanner";
import { StepIndicator } from "@/components/common/StepIndicator";
import { TextField } from "@/components/common/TextField";
import { TextLink } from "@/components/common/TextLink";
import { useSignUp } from "@/hooks/useSignUp";
import { colors, space, type } from "@/theme";

export function SignUpScreen() {
  const form = useSignUp();
  const router = useRouter();

  return (
    <ScreenContainer>
      <View style={styles.header}>
        <StepIndicator current={1} />
        <Text style={styles.title}>Create your account</Text>
        <Text style={styles.subtitle}>It takes about a minute.</Text>
      </View>

      <TextField
        label="Full name"
        value={form.values.name}
        onChangeText={(text) => form.setField("name", text)}
        error={form.errors.name}
        autoCapitalize="words"
        autoComplete="name"
        returnKeyType="next"
      />
      <TextField
        label="Email"
        value={form.values.email}
        onChangeText={(text) => form.setField("email", text)}
        error={form.errors.email}
        keyboardType="email-address"
        autoCapitalize="none"
        autoComplete="email"
        returnKeyType="next"
      />
      <TextField
        label="Password"
        value={form.values.password}
        onChangeText={(text) => form.setField("password", text)}
        error={form.errors.password}
        secure
        autoCapitalize="none"
        autoComplete="new-password"
        returnKeyType="done"
        onSubmitEditing={form.submit}
      />
      <PasswordStrength password={form.values.password} />

      {form.formError ? <StatusBanner tone="danger" message={form.formError} /> : null}

      <Button label="Create account" onPress={form.submit} loading={form.submitting} />
      <TextLink label="Already have an account? Sign in" onPress={() => router.replace("/login")} disabled={form.submitting} />
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  header: { gap: space[2], marginTop: space[4], marginBottom: space[2] },
  title: { ...type.display, color: colors.text, marginTop: space[3] },
  subtitle: { ...type.body, color: colors.textMuted },
});
