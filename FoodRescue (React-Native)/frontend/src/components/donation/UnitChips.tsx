// Quick choices for the unit ("kg", "trays"...). Tap one to fill the unit box; you can still type your own.
import { ScrollView, StyleSheet } from "react-native";

import { spacing } from "../../theme";
import { COMMON_UNITS } from "../../utils/donationForm";
import { Chip } from "../common/Chip";

export function UnitChips({ unit, onPick }: { unit: string; onPick: (unit: string) => void }) {
  return (
    <ScrollView horizontal showsHorizontalScrollIndicator={false} keyboardShouldPersistTaps="handled" contentContainerStyle={styles.row}>
      {COMMON_UNITS.map((u) => (
        <Chip key={u} label={u} selected={unit.trim().toLowerCase() === u} onPress={() => onPick(u)} />
      ))}
    </ScrollView>
  );
}

const styles = StyleSheet.create({ row: { gap: spacing.sm, paddingVertical: spacing.xxs } });
