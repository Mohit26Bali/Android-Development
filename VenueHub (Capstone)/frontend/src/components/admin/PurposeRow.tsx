/**
 * PurposeRow.tsx: one booking purpose in the administrator's list.
 *
 * Layer:   component
 * Uses:    Chip, Icon, theme, models/admin, utils/facilities, utils/bookings (hoursWord)
 * Used by: AdminPurposesScreen
 * Why:     shows what the purpose is, where it applies (a facility type, or any) and its longest booking. A switched-off
 *          purpose says so in words, because members no longer see it but old bookings still carry its name.
 */
import { Pressable, StyleSheet, Text, View } from "react-native";

import { Chip } from "@/components/common/Chip";
import { Icon } from "@/components/common/Icon";
import { AdminPurpose } from "@/models/admin";
import { colors, radius, space, type } from "@/theme";
import { hoursWord } from "@/utils/bookings";
import { facilityTypeLabel } from "@/utils/facilities";

export function PurposeRow({ purpose, onPress }: { purpose: AdminPurpose; onPress: () => void }) {
  const where = purpose.facilityType ? facilityTypeLabel(purpose.facilityType) : "Any facility";
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${purpose.name}, ${where}, up to ${hoursWord(purpose.maxHours)}${purpose.active ? "" : ", switched off"}. Edit`}
      onPress={onPress}
      style={({ pressed }) => [styles.card, pressed && styles.pressed, !purpose.active && styles.off]}
    >
      <View style={styles.text}>
        <Text style={styles.name}>{purpose.name}</Text>
        <Text style={styles.meta}>Up to {hoursWord(purpose.maxHours)}</Text>
        <View style={styles.chips}>
          <Chip label={where} />
          {!purpose.active ? <Chip label="Switched off" /> : null}
        </View>
      </View>
      <Icon name="chevron-right" size={24} color={colors.textMuted} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: { flexDirection: "row", alignItems: "center", gap: space[3], padding: space[4], borderRadius: radius.lg, borderWidth: 1, borderColor: colors.border, backgroundColor: colors.surface },
  pressed: { backgroundColor: colors.primaryTint },
  off: { backgroundColor: colors.surfaceSunken },
  text: { flex: 1, gap: space[1] },
  chips: { flexDirection: "row", gap: space[2] },
  name: { ...type.subtitle, color: colors.text },
  meta: { ...type.bodySmall, color: colors.textMuted },
});
