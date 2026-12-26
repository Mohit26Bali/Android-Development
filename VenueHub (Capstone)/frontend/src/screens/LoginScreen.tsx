/**
 * LoginScreen.tsx: the sign-in screen (layout only).
 *
 * Layer:   screen (what the person sees; no rules and no network calls)
 * Uses:    hooks/useLogin (form state, checks, signing in), hooks/useServerStatus (is the backend reachable),
 *          components (Logo, TextField, Button, TextLink, StatusBanner, DemoLogins, ScreenContainer), theme,
 *          expo-router (the link to the sign-up screen)
 * Used by: app/(auth)/login.tsx, the route file that shows this screen at "/login"
 * Why:     a screen only arranges components and wires them to a hook. All the logic is in the hooks, so
 *          this file stays short and a redesign cannot break the sign-in rules.
 */
import { useRouter } from "expo-router";
import { StyleSheet, Text, View } from "react-native";

import { DemoLogins } from "@/components/auth/DemoLogins";
import { Button } from "@/components/common/Button";
import { Logo } from "@/components/common/Logo";
import { ScreenContainer } from "@/components/common/ScreenContainer";
import { StatusBanner } from "@/components/common/StatusBanner";
import { TextField } from "@/components/common/TextField";
import { TextLink } from "@/components/common/TextLink";
import { useLogin } from "@/hooks/useLogin";
import { useServerStatus } from "@/hooks/useServerStatus";
import { colors, space, type } from "@/theme";

export function LoginScreen() {
  const form = useLogin();
  const server = useServerStatus();
  const router = useRouter();

  return (
    <ScreenContainer>
      <View style={styles.header}>
        <Logo />
        <Text style={styles.title}>Sign in</Text>
        <Text style={styles.tagline}>Your slot, held.</Text>
      </View>

      {server.status === "offline" ? (
        <StatusBanner
          tone="danger"
          message="Cannot reach the server. Check that the backend is running and this phone is on the same Wi-Fi."
          actionLabel="Try again"
          onAction={server.check}
        />
      ) : null}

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
        autoComplete="current-password"
        returnKeyType="done"
        onSubmitEditing={form.submit}
      />

      {form.formError ? <StatusBanner tone="danger" message={form.formError} /> : null}

      <Button label="Sign in" onPress={form.submit} loading={form.submitting} />
      <TextLink label="New here? Create an account" onPress={() => router.push("/sign-up")} disabled={form.submitting} />

      {form.demoLogins ? <DemoLogins onPick={form.fill} /> : null}
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  header: { alignItems: "flex-start", gap: space[2], marginTop: space[4], marginBottom: space[3] },
  title: { ...type.display, color: colors.text, marginTop: space[3] },
  tagline: { ...type.body, color: colors.textMuted },
});
