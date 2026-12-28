/**
 * ReviewsSection.tsx: the "Reviews" part of a facility's page: the average, the list, and a button to write one.
 *
 * Layer:   screen (a part of FacilityDetailScreen, in its own file so each stays short)
 * Uses:    hooks/useReviews, components (StarRating, ReviewCard, ReviewSheet, Button, StatusBanner, RowSkeleton)
 * Used by: screens/FacilityDetailScreen
 * Why:     reviews make a place feel real. The button appears only when the server says this member may review (a finished
 *          booking here); everyone else just reads. Editing and deleting your own review is in the same sheet.
 */
import { useState } from "react";
import { StyleSheet, Text, View } from "react-native";

import { Button } from "@/components/common/Button";
import { RowSkeleton } from "@/components/common/RowSkeleton";
import { StatusBanner } from "@/components/common/StatusBanner";
import { ReviewCard } from "@/components/review/ReviewCard";
import { ReviewSheet } from "@/components/review/ReviewSheet";
import { StarRating } from "@/components/review/StarRating";
import { useReviews } from "@/hooks/useReviews";
import { colors, space, type } from "@/theme";

export function ReviewsSection({ facilityId, facilityName }: { facilityId: number; facilityName: string }) {
  const r = useReviews(facilityId);
  const [open, setOpen] = useState(false);
  const data = r.reviews;

  async function save(rating: number, comment: string) {
    if (await r.save(rating, comment)) setOpen(false);
  }
  async function remove() {
    if (await r.remove()) setOpen(false);
  }

  return (
    <View style={styles.section}>
      <Text style={styles.heading}>Reviews</Text>
      {r.loading ? <RowSkeleton count={1} /> : null}
      {r.loadError ? <StatusBanner tone="danger" message={r.loadError} actionLabel="Try again" onAction={r.reload} /> : null}
      {data ? (
        <>
          <View style={styles.summary}>
            <Text style={styles.big}>{data.count > 0 ? data.average.toFixed(1) : "–"}</Text>
            <View style={styles.summaryText}>
              <StarRating rating={data.average} size={20} />
              <Text style={styles.count}>{data.count === 0 ? "No reviews yet" : `${data.count} ${data.count === 1 ? "review" : "reviews"}`}</Text>
            </View>
          </View>
          {data.canReview ? <Button label={data.mine ? "Edit your review" : "Write a review"} variant="secondary" onPress={() => { r.clearError(); setOpen(true); }} /> : null}
          {data.items.map((review) => (
            <ReviewCard key={review.id} review={review} />
          ))}
        </>
      ) : null}
      <ReviewSheet visible={open} existing={data?.mine ?? null} facilityName={facilityName} saving={r.saving} error={r.error} onSave={(a, c) => void save(a, c)} onDelete={() => void remove()} onClose={() => setOpen(false)} />
    </View>
  );
}

const styles = StyleSheet.create({
  section: { gap: space[3] },
  heading: { ...type.heading, color: colors.text },
  summary: { flexDirection: "row", alignItems: "center", gap: space[4] },
  big: { ...type.display, color: colors.text },
  summaryText: { gap: space[1] },
  count: { ...type.bodySmall, color: colors.textMuted },
});
