// Quick logins for the demo: one tap signs in as a seeded account.
// Hidden when EXPO_PUBLIC_SHOW_DEMO_LOGINS=false.
import { StyleSheet, Text, View } from "react-native";

import { spacing, theme, typography } from "../../theme";
import { Button } from "../common/Button";
import { DEMO_ACCOUNTS, DemoAccount } from "./demoAccounts";

interface DemoLoginButtonsProps {
  onPick: (account: DemoAccount) => void;
  disabled?: boolean;
}

export function DemoLoginButtons({ onPick, disabled }: DemoLoginButtonsProps) {
  return (
    <View style={styles.container}>
      <Text style={styles.caption}>Quick demo login</Text>
      <View style={styles.grid}>
        {DEMO_ACCOUNTS.map((account) => (
          <Button
            key={account.email}
            title={account.label}
            variant="secondary"
            disabled={disabled}
            onPress={() => onPick(account)}
            style={styles.button}
          />
        ))}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { gap: spacing.sm, marginTop: spacing.base },
  caption: { fontSize: typography.fontSize.sm, fontWeight: typography.fontWeight.semibold, color: theme.colors.textSecondary, textAlign: "center" },
  grid: { flexDirection: "row", flexWrap: "wrap", gap: spacing.sm },
  button: { flexBasis: "47%", flexGrow: 1 }, // two per row
});
