/**
 * DemoLogins.tsx: quick-fill buttons for the team's demo accounts.
 *
 * Layer:   component
 * Uses:    utils/demoAccounts (the list), theme
 * Used by: LoginScreen, only when the demo switch is on (EXPO_PUBLIC_SHOW_DEMO_LOGINS=true)
 * Why:     typing credentials during a demo is slow. Tapping a name fills the form; the person still presses
 *          Sign in, so the real sign-in path is what runs. It is hidden by default for real users.
 */
import { Pressable, StyleSheet, Text, View } from "react-native";

import { colors, radius, space, type } from "@/theme";
import { DEMO_ACCOUNTS, DEMO_PASSWORD } from "@/utils/demoAccounts";

export function DemoLogins({ onPick }: { onPick: (email: string, password: string) => void }) {
  return (
    <View style={styles.wrapper}>
      <Text style={styles.heading}>Demo accounts</Text>
      {DEMO_ACCOUNTS.map((account) => (
        <Pressable
          key={account.email}
          accessibilityRole="button"
          accessibilityLabel={`Fill in ${account.name}, ${account.role}`}
          onPress={() => onPick(account.email, DEMO_PASSWORD)}
          style={({ pressed }) => [styles.row, pressed && styles.pressed]}
        >
          <Text style={styles.name}>{account.name}</Text>
          <Text style={styles.role}>{account.role}</Text>
        </Pressable>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: { gap: space[2], marginTop: space[3] },
  heading: { ...type.overline, color: colors.textMuted, textTransform: "uppercase" },
  row: {
    minHeight: 48,
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingHorizontal: space[3],
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
  },
  pressed: { backgroundColor: colors.primaryTint },
  name: { ...type.subtitle, color: colors.text },
  role: { ...type.caption, color: colors.textMuted },
});
