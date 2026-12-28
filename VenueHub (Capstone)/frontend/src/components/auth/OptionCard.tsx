/**
 * OptionCard.tsx: a big tappable choice that can be switched on and off.
 *
 * Layer:   component
 * Uses:    theme, Icon
 * Used by: InterestsScreen (one card per usage choice)
 * Why:     several cards can be on at once, so it is a "checkbox" for screen readers. A chosen card has a
 *          thick petrol border, a tinted background AND a tick, so the state never relies on colour alone.
 *          Tall enough (64) for a thumb.
 */
import { Pressable, StyleSheet, Text, View } from "react-native";

import { Icon } from "@/components/common/Icon";
import { colors, pressedBackground, radius, ripple, space, type } from "@/theme";

interface OptionCardProps {
  title: string;
  hint: string;
  selected: boolean;
  onPress: () => void;
}

export function OptionCard({ title, hint, selected, onPress }: OptionCardProps) {
  return (
    <Pressable
      accessibilityRole="checkbox"
      accessibilityState={{ checked: selected }}
      accessibilityLabel={`${title}. ${hint}`}
      onPress={onPress}
      android_ripple={ripple}
      style={({ pressed }) => [styles.card, selected && styles.selected, pressed && !selected && styles.pressed]}
    >
      <View style={styles.text}>
        <Text style={styles.title}>{title}</Text>
        <Text style={styles.hint}>{hint}</Text>
      </View>
      <View style={[styles.box, selected && styles.boxOn]}>{selected ? <Icon name="check" size={18} color={colors.onPrimary} /> : null}</View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: {
    minHeight: 64,
    flexDirection: "row",
    alignItems: "center",
    gap: space[3],
    padding: space[3],
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
  },
  pressed: { backgroundColor: pressedBackground },
  selected: { borderWidth: 2, borderColor: colors.primary, backgroundColor: colors.primaryTint },
  text: { flex: 1, gap: 2 },
  title: { ...type.subtitle, color: colors.text },
  hint: { ...type.bodySmall, color: colors.textMuted },
  box: { width: 28, height: 28, borderRadius: radius.sm, borderWidth: 2, borderColor: colors.borderControl, alignItems: "center", justifyContent: "center" },
  boxOn: { backgroundColor: colors.primary, borderColor: colors.primary },
});
