/**
 * FacilityRow.tsx: one facility in the administrator's list: what it is, what it costs, and whether it is on.
 *
 * Layer:   component
 * Uses:    Chip, Icon, theme, models/facility, utils/facilities, utils/money
 * Used by: AdminFacilitiesScreen
 * Why:     the administrator needs the facts they edit (type, price, longest booking, hours) at a glance, and to see
 *          which facilities are switched off. "Switched off" is a word on a grey chip, never only a dimmed card.
 */
import { Pressable, StyleSheet, Text, View } from "react-native";

import { Chip } from "@/components/common/Chip";
import { Icon } from "@/components/common/Icon";
import { FacilityResponse } from "@/models/facility";
import { colors, radius, space, type } from "@/theme";
import { describeHours, describeLongest, facilityTypeLabel } from "@/utils/facilities";
import { describePrice } from "@/utils/money";

export function FacilityRow({ facility, onPress }: { facility: FacilityResponse; onPress: () => void }) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${facility.name}, ${facilityTypeLabel(facility.type)}, ${describePrice(facility.pricePerHourPaise)}${facility.active ? "" : ", switched off"}. Edit`}
      onPress={onPress}
      style={({ pressed }) => [styles.card, pressed && styles.pressed, !facility.active && styles.off]}
    >
      <View style={styles.text}>
        <View style={styles.chips}>
          <Chip label={facilityTypeLabel(facility.type)} />
          {!facility.active ? <Chip label="Switched off" /> : null}
        </View>
        <Text style={styles.name}>{facility.name}</Text>
        <Text style={styles.meta}>{describePrice(facility.pricePerHourPaise)} · {describeLongest(facility.maxHours)}</Text>
        <Text style={styles.meta}>{describeHours(facility.openingTime.slice(0, 5), facility.closingTime.slice(0, 5))} · {facility.location}</Text>
      </View>
      <Icon name="chevron-right" size={24} color={colors.textMuted} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: { flexDirection: "row", alignItems: "center", gap: space[3], padding: space[4], borderRadius: radius.lg, borderWidth: 1, borderColor: colors.border, backgroundColor: colors.surface },
  pressed: { backgroundColor: colors.primaryTint },
  off: { backgroundColor: colors.surfaceSunken },
  text: { flex: 1, gap: 2 },
  chips: { flexDirection: "row", gap: space[2] },
  name: { ...type.subtitle, color: colors.text },
  meta: { ...type.bodySmall, color: colors.textMuted },
});
