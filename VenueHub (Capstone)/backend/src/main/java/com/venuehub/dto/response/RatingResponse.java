package com.venuehub.dto.response;

/** A facility's average rating (one decimal) and number of reviews, for the stars on the facility cards. */
public record RatingResponse(Long facilityId, double average, long count) {
}
