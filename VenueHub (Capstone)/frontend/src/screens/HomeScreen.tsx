/**
 * HomeScreen.tsx: the first screen after signing in (a placeholder until the facility list is built).
 *
 * Layer:   screen (layout only)
 * Uses:    store (who is signed in, and signing out), components (ScreenContainer, Button, StatusBanner), theme
 * Used by: app/(app)/index.tsx, the route file that shows this screen at "/"
 * Why:     proves the whole chain works end to end: the token from the backend is saved, the signed-in screens
 *          are unlocked, and the name and role in the token come through. The facility list replaces this next.
 */
import { StyleSheet, Text, View } from "react-native";

import { Button } from "@/components/common/Button";
import { ScreenContainer } from "@/components/common/ScreenContainer";
import { StatusBanner } from "@/components/common/StatusBanner";
import { useAuth } from "@/store";
import { colors, space, type } from "@/theme";

export function HomeScreen() {
  const { session, signOut } = useAuth();

  return (
    <ScreenContainer>
      <View style={styles.header}>
        <Text style={styles.overline}>{session?.role === "ADMIN" ? "Administrator" : "Member"}</Text>
        <Text style={styles.title}>Hello, {session?.name}</Text>
      </View>

      <StatusBanner tone="success" message="You are signed in. The facility list and booking screens come next." />

      <Button label="Sign out" variant="secondary" onPress={signOut} />
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  header: { gap: space[1], marginTop: space[4] },
  overline: { ...type.overline, color: colors.textMuted, textTransform: "uppercase" },
  title: { ...type.display, color: colors.text },
});
