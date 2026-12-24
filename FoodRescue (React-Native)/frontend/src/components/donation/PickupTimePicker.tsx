// "Available for": how long the food can be collected, as four simple choices.
import { StyleSheet, Text, View } from "react-native";

import { semantic, spacing, theme, typography } from "../../theme";
import { useNow } from "../../hooks/useNow";
import { describePickupDeadline, PICKUP_OPTIONS } from "../../utils/pickupTimes";
import { Chip } from "../common/Chip";

interface PickupTimePickerProps {
  hours: number;
  onSelect: (hours: number) => void;
  error?: string;
}

export function PickupTimePicker({ hours, onSelect, error }: PickupTimePickerProps) {
  const now = useNow();

  return (
    <View style={styles.container}>
      <Text style={styles.label}>Available for</Text>
      <View style={styles.row}>
        {PICKUP_OPTIONS.map((option) => (
          <Chip key={option.hours} label={option.label} selected={hours === option.hours} onPress={() => onSelect(option.hours)} />
        ))}
      </View>
      {/* The real deadline, so the donor can check it before submitting */}
      <Text style={styles.deadline} accessibilityLiveRegion="polite">
        {describePickupDeadline(hours, now)}
      </Text>
      <Text style={styles.helper}>Counted from the moment you tap Create.</Text>
      {error ? <Text style={styles.error}>{error}</Text> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { gap: spacing.xs },
  label: { fontSize: typography.fontSize.md, fontWeight: typography.fontWeight.semibold, color: theme.colors.textSecondary },
  row: { flexDirection: "row", flexWrap: "wrap", gap: spacing.sm },
  deadline: { fontSize: typography.fontSize.base, fontWeight: typography.fontWeight.semibold, color: theme.colors.textPrimary },
  helper: { fontSize: typography.fontSize.sm, color: theme.colors.textSecondary },
  error: { fontSize: typography.fontSize.sm, color: semantic.danger.main },
});
