// The row of category chips above the Discover list: "All", then one chip per category.
// Scrolls sideways when it does not fit.
import { ScrollView, StyleSheet } from "react-native";

import { DonationCategory } from "../../models/donation";
import { spacing } from "../../theme";
import { CATEGORIES, CATEGORY_LABELS } from "../../utils/categories";
import { Chip } from "../common/Chip";

interface CategoryFilterProps {
  selected: DonationCategory | null; // null = "All"
  onSelect: (category: DonationCategory | null) => void;
}

export function CategoryFilter({ selected, onSelect }: CategoryFilterProps) {
  return (
    <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.row} style={styles.scroll}>
      <Chip label="All" selected={selected === null} onPress={() => onSelect(null)} />
      {CATEGORIES.map((category) => (
        <Chip key={category} label={CATEGORY_LABELS[category]} selected={selected === category} onPress={() => onSelect(category)} />
      ))}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  scroll: { flexGrow: 0 }, // do not let the row take over the whole screen height
  row: { paddingHorizontal: spacing.base, paddingVertical: spacing.sm, gap: spacing.sm },
});
