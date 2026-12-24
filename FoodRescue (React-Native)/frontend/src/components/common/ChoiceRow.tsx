// One option in a "choose one" list (radio-style): a title, an optional second line, and a selected look.
import { StyleSheet, Text, View } from "react-native";

import { components, spacing, theme, typography } from "../../theme";
import { haptics } from "../../utils/haptics";
import { FIELD_BORDER } from "./fieldStyles";
import { PressableScale } from "./PressableScale";

interface ChoiceRowProps {
  title: string;
  subtitle?: string;
  selected: boolean;
  onPress: () => void;
}

export function ChoiceRow({ title, subtitle, selected, onPress }: ChoiceRowProps) {
  return (
    <PressableScale
      onPress={() => {
        if (!selected) haptics.selection();
        onPress();
      }}
      accessibilityRole="radio"
      accessibilityState={{ selected }}
      accessibilityLabel={subtitle ? `${title}, ${subtitle}` : title}
      style={[styles.row, selected ? styles.rowSelected : styles.rowIdle]}
    >
      {/* The ring is filled when selected, so the choice is clear without relying on colour alone */}
      <View style={[styles.ring, selected && styles.ringSelected]}>{selected ? <View style={styles.dot} /> : null}</View>
      <View style={styles.texts}>
        <Text style={styles.title}>{title}</Text>
        {subtitle ? <Text style={styles.subtitle}>{subtitle}</Text> : null}
      </View>
    </PressableScale>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: "row", alignItems: "center", gap: spacing.md, minHeight: components.button.height.md, padding: spacing.md, borderRadius: components.input.radius, borderWidth: 1.5 },
  rowIdle: { borderColor: FIELD_BORDER, backgroundColor: theme.colors.surface },
  rowSelected: { borderColor: theme.colors.primary, backgroundColor: theme.colors.primarySubtle },
  ring: { width: 22, height: 22, borderRadius: 11, borderWidth: 2, borderColor: FIELD_BORDER, alignItems: "center", justifyContent: "center" },
  ringSelected: { borderColor: theme.colors.primary },
  dot: { width: 10, height: 10, borderRadius: 5, backgroundColor: theme.colors.primary },
  texts: { flex: 1 },
  title: { fontSize: typography.fontSize.base, fontWeight: typography.fontWeight.semibold, color: theme.colors.textPrimary },
  subtitle: { fontSize: typography.fontSize.sm, color: theme.colors.textSecondary },
});
