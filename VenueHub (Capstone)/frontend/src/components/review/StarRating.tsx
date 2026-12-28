/**
 * StarRating.tsx: five stars for a rating, with an optional number and count: "★★★★☆ 4.2 (12)".
 *
 * Layer:   component
 * Uses:    Star, theme
 * Used by: FacilityCard, ReviewsSection, ReviewCard
 * Why:     one look for ratings everywhere. The words are spoken as "Rated 4.2 out of 5 from 12 reviews" for screen readers.
 */
import { StyleSheet, Text, View } from "react-native";

import { Star } from "@/components/common/Star";
import { colors, space, type } from "@/theme";

interface Props {
  rating: number;
  count?: number;
  size?: number;
  showNumber?: boolean;
}

export function StarRating({ rating, count, size = 16, showNumber = false }: Props) {
  const full = Math.round(rating);
  const words = count === undefined ? `Rated ${rating} out of 5` : `Rated ${rating} out of 5 from ${count} ${count === 1 ? "review" : "reviews"}`;
  return (
    <View style={styles.row} accessible accessibilityLabel={words}>
      {[1, 2, 3, 4, 5].map((n) => (
        <Star key={n} filled={n <= full} size={size} />
      ))}
      {showNumber ? <Text style={styles.number}>{rating.toFixed(1)}</Text> : null}
      {count !== undefined ? <Text style={styles.count}>({count})</Text> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: "row", alignItems: "center", gap: 2 },
  number: { ...type.label, color: colors.text, marginLeft: space[1] },
  count: { ...type.bodySmall, color: colors.textMuted, marginLeft: space[1] },
});
