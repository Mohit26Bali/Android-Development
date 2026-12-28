/**
 * FacilityCard.tsx: one facility in the list.
 *
 * Layer:   component
 * Uses:    FacilityImage, Chip, utils/facilities (the words), theme
 * Used by: FacilitiesScreen
 * Why:     photo-led: the picture at 3:2 with the price as a pill on it, then the name and one line of place and
 *          capacity. The whole card is the touch target, with a border and no shadow. "For you" marks facilities that match
 *          what the member said they will use VenueHub for.
 */
import { StyleSheet, Text, View } from "react-native";

import { Chip } from "@/components/common/Chip";
import { PressScale } from "@/components/motion/PressScale";
import { Facility } from "@/models/facility";
import { colors, radius, space, type } from "@/theme";
import { describeCapacity, facilityTypeLabel } from "@/utils/facilities";
import { describePrice } from "@/utils/money";
import { StarRating } from "@/components/review/StarRating";
import { FacilityImage } from "./FacilityImage";

interface FacilityCardProps {
  facility: Facility;
  suggested: boolean;
  rating: { average: number; count: number } | null;
  onPress: () => void;
}

export function FacilityCard({ facility, suggested, rating, onPress }: FacilityCardProps) {
  return (
    <PressScale
      feel="light"
      accessibilityRole="button"
      accessibilityLabel={`${facility.name}, ${facilityTypeLabel(facility.type)}, ${facility.location}, ${describeCapacity(facility.capacity)}, ${describePrice(facility.pricePerHourPaise)}`}
      onPress={onPress}
      style={({ pressed }) => [styles.card, pressed && styles.pressed]}
    >
      <View>
        <FacilityImage name={facility.name} type={facility.type} photoUri={facility.photoUri} />
        <View style={styles.price}>
          <Text style={styles.priceText}>{describePrice(facility.pricePerHourPaise)}</Text>
        </View>
      </View>
      <View style={styles.body}>
        <Text style={styles.title}>{facility.name}</Text>
        <Text style={styles.meta}>
          {facility.location} · {describeCapacity(facility.capacity)}
        </Text>
        {rating ? <StarRating rating={rating.average} count={rating.count} size={14} showNumber /> : null}
        <View style={styles.chips}>
          <Chip label={facilityTypeLabel(facility.type)} />
          {suggested ? <Chip label="For you" tone="primary" /> : null}
        </View>
      </View>
    </PressScale>
  );
}

const styles = StyleSheet.create({
  card: { borderRadius: radius.lg, borderWidth: 1, borderColor: colors.border, backgroundColor: colors.surface, overflow: "hidden" },
  pressed: { backgroundColor: colors.primaryTint },
  price: { position: "absolute", right: space[3], bottom: space[3], backgroundColor: colors.secondary, borderRadius: radius.full, paddingHorizontal: space[3], paddingVertical: space[1] },
  priceText: { ...type.label, color: colors.onSecondary },
  body: { padding: space[3], gap: space[1] },
  title: { ...type.subtitle, color: colors.text },
  meta: { ...type.bodySmall, color: colors.textMuted },
  chips: { flexDirection: "row", gap: space[2], marginTop: space[2] },
});
