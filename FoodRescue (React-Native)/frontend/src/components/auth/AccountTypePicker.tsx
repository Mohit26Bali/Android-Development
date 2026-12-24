// First choice on the sign-up form: am I giving food, or receiving it for an organisation?
import { StyleSheet, Text, View } from "react-native";

import { spacing, theme, typography } from "../../theme";
import { AccountType } from "../../utils/signUpForm";
import { ChoiceRow } from "../common/ChoiceRow";

interface AccountTypePickerProps {
  selected: AccountType;
  onSelect: (type: AccountType) => void;
}

export function AccountTypePicker({ selected, onSelect }: AccountTypePickerProps) {
  return (
    <View style={styles.container} accessibilityRole="radiogroup">
      <Text style={styles.label}>I want to...</Text>
      <ChoiceRow title="Donate food" subtitle="I am a restaurant, bakery, store or individual" selected={selected === "DONOR"} onPress={() => onSelect("DONOR")} />
      <ChoiceRow title="Receive food" subtitle="I represent a food bank, shelter or charity" selected={selected === "ORGANISATION"} onPress={() => onSelect("ORGANISATION")} />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { gap: spacing.sm },
  label: { fontSize: typography.fontSize.md, fontWeight: typography.fontWeight.semibold, color: theme.colors.textSecondary },
});
