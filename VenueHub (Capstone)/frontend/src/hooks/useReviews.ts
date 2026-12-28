/**
 * useReviews.ts: one facility's reviews, and writing, editing or deleting the member's own.
 *
 * Layer:   hook
 * Uses:    useAsyncData, services/reviewService
 * Used by: ReviewsSection
 * Why:     after a change the list is reloaded from the server, so the average and the order are always the server's. A
 *          refusal (for example "You can review a facility after one of your bookings there has ended") is kept in `error`.
 */
import { useRef, useState } from "react";

import { errorMessage } from "../services/ApiError";
import { getReviews, removeReview, saveReview } from "../services/reviewService";
import { useAsyncData } from "./useAsyncData";

export function useReviews(facilityId: number) {
  const state = useAsyncData(() => getReviews(facilityId), [facilityId]);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const busy = useRef(false);

  async function run(action: () => Promise<unknown>): Promise<boolean> {
    if (busy.current) return false;
    busy.current = true;
    setSaving(true);
    setError(null);
    try {
      await action();
      await state.refresh();
      return true;
    } catch (e) {
      setError(errorMessage(e));
      return false;
    } finally {
      busy.current = false;
      setSaving(false);
    }
  }

  return {
    reviews: state.data,
    loading: state.loading,
    loadError: state.error,
    reload: state.reload,
    saving,
    error,
    clearError: () => setError(null),
    save: (rating: number, comment: string) => run(() => saveReview(facilityId, rating, comment)),
    remove: () => run(() => removeReview(facilityId)),
  };
}
