/**
 * review.ts: ratings and reviews of a facility (types only).
 *
 * Layer:   model
 * Used by: reviewService, useReviews, useFacilities, the review components
 * Why:     matches the backend's ReviewsResponse, ReviewResponse and RatingResponse.
 */
export interface Review {
  id: number;
  /** First name and last initial, e.g. "Sachin S.". */
  memberName: string;
  rating: number;
  comment: string | null;
  createdAt: string;
  mine: boolean;
}

export interface Reviews {
  /** 0 when there are no reviews. */
  average: number;
  count: number;
  /** True when this member has a finished booking here and may write (or edit) a review. */
  canReview: boolean;
  mine: Review | null;
  items: Review[];
}

export interface Rating {
  facilityId: number;
  average: number;
  count: number;
}
