/**
 * LockScreen.tsx: shown at start when the person turned on "Unlock with fingerprint".
 *
 * Layer:   screen
 * Uses:    hooks/useUnlock (the phone's prompt), store (sign out), components (Logo, Button, TextLink), theme
 * Used by: navigation/AppStack (instead of the app while the session is locked)
 * Why:     the saved login is still valid, but someone else may be holding the phone. The prompt opens by itself; if it is
 *          cancelled, a button asks again, and "Sign out instead" is always there so nobody is stuck. Only the phone's
 *          yes or no is used.
 */
import { StyleSheet, Text, View } from "react-native";

import { Button } from "@/components/common/Button";
import { Logo } from "@/components/common/Logo";
import { ScreenFrame } from "@/components/common/ScreenFrame";
import { TextLink } from "@/components/common/TextLink";
import { useUnlock } from "@/hooks/useUnlock";
import { useAuth } from "@/store";
import { colors, space, type } from "@/theme";

export function LockScreen() {
  const { signOut } = useAuth();
  const { failed, ask } = useUnlock();

  return (
    <ScreenFrame edges={["top", "bottom"]}>
      <View style={styles.page}>
        <Logo tone="dark" />
        <Text style={styles.title}>VenueHub is locked</Text>
        <Text style={styles.body}>{failed ? "That did not work. Try again." : "Use your fingerprint, face or screen lock to continue."}</Text>
        <Button label="Unlock" onPress={() => void ask()} />
        <TextLink label="Sign out instead" onPress={signOut} />
      </View>
    </ScreenFrame>
  );
}

const styles = StyleSheet.create({
  page: { flex: 1, justifyContent: "center", padding: space[5], gap: space[4], backgroundColor: colors.secondary },
  title: { ...type.display, color: colors.onSecondary },
  body: { ...type.body, color: colors.onSecondary },
});
