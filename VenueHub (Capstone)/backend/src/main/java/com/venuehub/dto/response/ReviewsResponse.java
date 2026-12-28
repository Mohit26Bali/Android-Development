package com.venuehub.dto.response;

import java.util.List;

/**
 * Everything the reviews section of a facility page needs: the average and count, whether the viewer may write one now,
 * the viewer's own review (if any), and the list, newest first. average is 0 when there are none.
 */
public record ReviewsResponse(double average, long count, boolean canReview, ReviewResponse mine, List<ReviewResponse> items) {
}
