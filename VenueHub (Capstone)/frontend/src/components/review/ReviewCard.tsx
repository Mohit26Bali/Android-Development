/**
 * ReviewCard.tsx: one review: who, stars, when, and the comment.
 *
 * Layer:   component
 * Uses:    StarRating, Chip, theme, utils/time
 * Used by: ReviewsSection
 * Why:     the reviewer is first name and last initial; your own review is marked "You".
 */
import { StyleSheet, Text, View } from "react-native";

import { Chip } from "@/components/common/Chip";
import { Review } from "@/models/review";
import { colors, radius, space, type } from "@/theme";
import { formatDay, dateKeyOf, parseInstant } from "@/utils/time";
import { StarRating } from "./StarRating";

export function ReviewCard({ review }: { review: Review }) {
  return (
    <View style={styles.card}>
      <View style={styles.top}>
        <Text style={styles.name}>{review.memberName}</Text>
        {review.mine ? <Chip label="You" tone="primary" /> : null}
      </View>
      <View style={styles.top}>
        <StarRating rating={review.rating} size={14} />
        <Text style={styles.when}>{formatDay(dateKeyOf(parseInstant(review.createdAt)))}</Text>
      </View>
      {review.comment ? <Text style={styles.comment}>{review.comment}</Text> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  card: { gap: space[2], padding: space[4], borderRadius: radius.lg, borderWidth: 1, borderColor: colors.border, backgroundColor: colors.surface },
  top: { flexDirection: "row", alignItems: "center", gap: space[2], justifyContent: "space-between" },
  name: { ...type.subtitle, color: colors.text },
  when: { ...type.caption, color: colors.textMuted },
  comment: { ...type.body, color: colors.text },
});
