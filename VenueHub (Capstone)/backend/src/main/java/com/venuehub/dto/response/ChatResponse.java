package com.venuehub.dto.response;

import java.time.Instant;
import java.util.List;

/**
 * The assistant's answer: a short text, plus cards the app draws under it. The cards are filled from what the tools really
 * found in the database (never from the model's words), so a booking or a rating on a card is always real.
 */
public record ChatResponse(String reply, List<BookingCard> bookings, List<FacilityCard> facilities) {

    public record BookingCard(Long id, Long facilityId, String facility, Instant startAt, Instant endAt, String status, int hours, long amountPaise) {}

    /** averageRating is 0 and ratingCount 0 when the facility has no reviews. */
    public record FacilityCard(Long id, String name, String type, String location, long pricePerHourPaise, double averageRating, long ratingCount, String photoUrl) {}
}
