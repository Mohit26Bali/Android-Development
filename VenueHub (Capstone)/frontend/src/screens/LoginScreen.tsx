/**
 * LoginScreen.tsx: the sign-in screen: a doorway under a sky that follows the clock, and the form on a sheet below.
 *
 * Layer:   screen (what the person sees; no rules and no network calls)
 * Uses:    hooks (useLogin, useBiometricLogin, useServerStatus), components (SkyStage, DoorwayHero, TextField, Button, TextLink,
 *          StatusBanner, DemoLogins), utils/sky, theme, expo-router (the link to sign-up)
 * Used by: app/(auth)/login.tsx, the route file that shows this screen at "/login"
 * Why:     most sign-in screens look alike, so this one has a little life: the doorway from the logo reacts to the person. Door ajar
 *          and eyes following while the email is typed, door shut and eyes closed for the password, thought dots while signing in,
 *          a shake and a frown for a wrong password, doors flung open on success. The header shrinks while typing so the form
 *          keeps its room. The form itself is deliberately ordinary (labels, Show/Hide, autofill) so it stays easy and accessible.
 *          All the rules are in the hooks; this file only arranges things and works out the doorway's mood.
 */
import { useRouter } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { useEffect, useState } from "react";
import { Animated, Easing, KeyboardAvoidingView, ScrollView, StyleSheet, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { DemoLogins } from "@/components/auth/DemoLogins";
import { DoorMood, DoorwayHero } from "@/components/auth/DoorwayHero";
import { ServerAddressSheet } from "@/components/auth/ServerAddressSheet";
import { SkyStage } from "@/components/auth/SkyStage";
import { Button } from "@/components/common/Button";
import { StatusBanner } from "@/components/common/StatusBanner";
import { TextField } from "@/components/common/TextField";
import { TextLink } from "@/components/common/TextLink";
import { FadeInUp } from "@/components/motion/FadeInUp";
import { haptic } from "@/components/motion/haptics";
import { useReduceMotion } from "@/components/motion/useReduceMotion";
import { useBiometricLogin } from "@/hooks/useBiometricLogin";
import { useLogin } from "@/hooks/useLogin";
import { useServerAddress } from "@/hooks/useServerAddress";
import { useServerStatus } from "@/hooks/useServerStatus";
import { colors, KEYBOARD_BEHAVIOR, radius, space, type } from "@/theme";
import { skyFor } from "@/utils/sky";

export function LoginScreen() {
  const form = useLogin();
  const fingerprint = useBiometricLogin();
  const server = useServerStatus();
  const [addressOpen, setAddressOpen] = useState(false);
  const address = useServerAddress(server.check);
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const reduce = useReduceMotion();
  const sky = skyFor(new Date().getHours());
  const [focus, setFocus] = useState<"none" | "email" | "password">("none");
  const [stageHeight] = useState(() => new Animated.Value(300));
  const compact = focus !== "none";
  // an error key can stay behind with an empty value after typing, so look at the values, not the keys
  const problem = Boolean(form.formError) || Object.values(form.errors).some(Boolean);

  useEffect(() => {
    if (problem) haptic("error"); // a wrong password should be felt as well as read
  }, [problem]);

  useEffect(() => {
    Animated.timing(stageHeight, { toValue: compact ? 214 : 300, duration: reduce ? 0 : 260, easing: Easing.out(Easing.cubic), useNativeDriver: false }).start();
  }, [compact, reduce, stageHeight]);

  const mood: DoorMood = form.succeeded ? "welcome" : form.submitting ? "thinking" : problem ? "sorry" : focus === "password" ? "password" : focus === "email" ? "email" : "idle";
  const look = Math.max(-1, Math.min(1, (form.values.email.length / 24) * 2 - 1));
  const ink = sky.dark ? colors.onSecondary : colors.text;

  return (
    <View style={styles.root}>
      <StatusBar style={sky.dark ? "light" : "dark"} />
      <SkyStage sky={sky} style={{ height: Animated.add(stageHeight, insets.top) }}>
        <DoorwayHero mood={mood} look={look} size={compact ? 118 : 160} dark={sky.dark} />
        <Text style={[styles.brand, { color: ink }]}>VenueHub</Text>
        {compact ? null : <Text style={[styles.tagline, { color: ink }]}>{sky.greeting}. Your slot, held.</Text>}
        <View style={{ height: space[6] + 8 }} />
      </SkyStage>

      <KeyboardAvoidingView style={styles.sheetHost} behavior={KEYBOARD_BEHAVIOR}>
        <FadeInUp distance={40} style={styles.sheet}>
          <ScrollView contentContainerStyle={styles.form} keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}>
            <Text style={styles.title}>Sign in</Text>
            {server.status === "offline" ? (
              <StatusBanner tone="danger" message={`We could not reach VenueHub. Check your internet connection and try again.${__DEV__ ? `\n\n[dev] ${server.address}\n[dev] ${server.reason}` : ""}`} actionLabel="Try again" onAction={server.check} />
            ) : null}
            {server.status === "offline" ? <TextLink label="Change server address" onPress={() => setAddressOpen(true)} /> : null}
            <TextField
              label="Email"
              value={form.values.email}
              onChangeText={(text) => form.setField("email", text)}
              onFocusChange={(on) => setFocus(on ? "email" : "none")}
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
              onFocusChange={(on) => setFocus(on ? "password" : "none")}
              error={form.errors.password}
              secure
              autoCapitalize="none"
              autoComplete="current-password"
              returnKeyType="done"
              onSubmitEditing={form.submit}
            />
            {fingerprint.message ? <StatusBanner tone="info" message={fingerprint.message} /> : null}
            {form.formError ? <StatusBanner tone="danger" message={form.formError} /> : null}
            <Button label="Sign in" onPress={form.submit} loading={form.submitting} />
            {fingerprint.email ? <Button label="Sign in with fingerprint" variant="secondary" onPress={() => void fingerprint.signInWithFingerprint()} loading={fingerprint.busy} /> : null}
            <TextLink label="New here? Create an account" onPress={() => router.push("/sign-up")} disabled={form.submitting} />
            {form.demoLogins ? <DemoLogins onPick={form.fill} /> : null}
          </ScrollView>
        </FadeInUp>
      </KeyboardAvoidingView>
      <ServerAddressSheet visible={addressOpen} onClose={() => setAddressOpen(false)} current={address.current} automatic={address.automatic} busy={address.busy} error={address.error} onSave={address.save} onAutomatic={address.useAutomatic} />
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.background },
  brand: { ...type.display, marginTop: space[1] },
  tagline: { ...type.body, opacity: 0.9, marginTop: 2 },
  sheetHost: { flex: 1, marginTop: -28 },
  sheet: { flex: 1, backgroundColor: colors.background, borderTopLeftRadius: 28, borderTopRightRadius: 28, overflow: "hidden" },
  form: { padding: space[4], paddingTop: space[5], paddingBottom: space[6], gap: space[4] },
  title: { ...type.display, color: colors.text },
});
