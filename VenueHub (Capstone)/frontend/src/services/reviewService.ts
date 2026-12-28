/**
 * reviewService.ts: the review calls.
 *
 * Layer:   service
 * Uses:    api.ts, models/review.ts
 * Used by: useReviews (one facility's reviews), useFacilities (the stars on the cards)
 * Why:     the server decides who may review (a finished booking) and keeps one review per member; the app only asks and shows.
 */
import { Rating, Review, Reviews } from "../models/review";
import { request } from "./api";

export function getReviews(facilityId: number): Promise<Reviews> {
  return request<Reviews>("GET", `/facilities/${facilityId}/reviews`);
}

/** Writes the member's review, or replaces the one they wrote before. */
export function saveReview(facilityId: number, rating: number, comment: string): Promise<Review> {
  return request<Review>("PUT", `/facilities/${facilityId}/reviews`, { rating, comment: comment.trim() });
}

export async function removeReview(facilityId: number): Promise<void> {
  await request<null>("DELETE", `/facilities/${facilityId}/reviews`);
}

/** The average and count for every reviewed facility (one call, for the facility cards). */
export function getRatings(): Promise<Rating[]> {
  return request<Rating[]>("GET", "/facilities/ratings");
}
