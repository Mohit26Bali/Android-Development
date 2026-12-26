/**
 * FacilityCard.tsx: one facility in the list.
 *
 * Layer:   component
 * Uses:    FacilityImage, Chip, utils/facilities (the words), theme
 * Used by: FacilitiesScreen
 * Why:     the design system's card: the picture at 3:2, the name, then location and capacity on one line. The
 *          whole card is the touch target, with a border and no shadow. "For you" marks facilities that match
 *          what the member said they will use VenueHub for.
 */
import { Pressable, StyleSheet, Text, View } from "react-native";

import { Chip } from "@/components/common/Chip";
import { Facility } from "@/models/facility";
import { colors, radius, space, type } from "@/theme";
import { describeCapacity, facilityTypeLabel } from "@/utils/facilities";
import { FacilityImage } from "./FacilityImage";

interface FacilityCardProps {
  facility: Facility;
  suggested: boolean;
  onPress: () => void;
}

export function FacilityCard({ facility, suggested, onPress }: FacilityCardProps) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${facility.name}, ${facilityTypeLabel(facility.type)}, ${facility.location}, ${describeCapacity(facility.capacity)}`}
      onPress={onPress}
      style={({ pressed }) => [styles.card, pressed && styles.pressed]}
    >
      <FacilityImage name={facility.name} type={facility.type} photoUri={facility.photoUri} />
      <View style={styles.body}>
        <Text style={styles.title}>{facility.name}</Text>
        <Text style={styles.meta}>
          {facility.location} · {describeCapacity(facility.capacity)}
        </Text>
        <View style={styles.chips}>
          <Chip label={facilityTypeLabel(facility.type)} />
          {suggested ? <Chip label="For you" tone="primary" /> : null}
        </View>
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: { borderRadius: radius.lg, borderWidth: 1, borderColor: colors.border, backgroundColor: colors.surface, overflow: "hidden" },
  pressed: { backgroundColor: colors.primaryTint },
  body: { padding: space[3], gap: space[1] },
  title: { ...type.subtitle, color: colors.text },
  meta: { ...type.bodySmall, color: colors.textMuted },
  chips: { flexDirection: "row", gap: space[2], marginTop: space[2] },
});
