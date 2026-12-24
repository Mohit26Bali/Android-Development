// Choose ONE category for a new donation: chips that wrap onto several lines.
import { StyleSheet, Text, View } from "react-native";

import { DonationCategory } from "../../models/donation";
import { semantic, spacing, theme, typography } from "../../theme";
import { CATEGORIES, CATEGORY_LABELS } from "../../utils/categories";
import { Chip } from "../common/Chip";

interface CategoryPickerProps {
  selected: DonationCategory | null;
  onSelect: (category: DonationCategory) => void;
  error?: string;
}

export function CategoryPicker({ selected, onSelect, error }: CategoryPickerProps) {
  return (
    <View style={styles.container}>
      <Text style={styles.label}>Category</Text>
      <View style={styles.row}>
        {CATEGORIES.map((category) => (
          <Chip key={category} label={CATEGORY_LABELS[category]} selected={selected === category} onPress={() => onSelect(category)} />
        ))}
      </View>
      {error ? (
        <Text style={styles.error} accessibilityLiveRegion="polite">
          {error}
        </Text>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { gap: spacing.xs },
  label: { fontSize: typography.fontSize.md, fontWeight: typography.fontWeight.semibold, color: theme.colors.textSecondary },
  row: { flexDirection: "row", flexWrap: "wrap", gap: spacing.sm },
  error: { fontSize: typography.fontSize.sm, color: semantic.danger.main },
});
