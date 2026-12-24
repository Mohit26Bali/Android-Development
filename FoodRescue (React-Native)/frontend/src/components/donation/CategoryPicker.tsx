// Choose ONE category for a new donation: chips that wrap onto several lines.
import { Animated, StyleSheet, Text, View } from "react-native";

import { useShake } from "../../hooks/useShake";
import { DonationCategory } from "../../models/donation";
import { semantic, spacing, theme, typography } from "../../theme";
import { CATEGORIES, CATEGORY_LABELS } from "../../utils/categories";
import { Chip } from "../common/Chip";

interface CategoryPickerProps {
  selected: DonationCategory | null;
  onSelect: (category: DonationCategory) => void;
  error?: string;
  shakeSignal?: number;
  locked?: boolean; // editing: the category cannot change, so only the chosen one is shown
}

export function CategoryPicker({ selected, onSelect, error, shakeSignal, locked = false }: CategoryPickerProps) {
  const shake = useShake(shakeSignal, !!error);
  return (
    <Animated.View style={[styles.container, shake]}>
      <Text style={styles.label}>Category</Text>
      <View style={styles.row}>
        {CATEGORIES.filter((category) => !locked || category === selected).map((category) => (
          <Chip key={category} label={CATEGORY_LABELS[category]} selected={selected === category} onPress={() => onSelect(category)} />
        ))}
      </View>
      {locked ? <Text style={styles.note}>The category cannot be changed after publishing.</Text> : null}
      {error ? (
        <Text style={styles.error} accessibilityLiveRegion="polite">
          {error}
        </Text>
      ) : null}
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  container: { gap: spacing.xs },
  label: { fontSize: typography.fontSize.md, fontWeight: typography.fontWeight.semibold, color: theme.colors.textSecondary },
  row: { flexDirection: "row", flexWrap: "wrap", gap: spacing.sm },
  note: { fontSize: typography.fontSize.sm, color: theme.colors.textSecondary },
  error: { fontSize: typography.fontSize.sm, color: semantic.danger.main },
});
