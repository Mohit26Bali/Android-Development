package com.venuehub.dto.response;

/** A member's own numbers: confirmed bookings, how many are still ahead, hours, money spent, the facility booked most, cancellations. */
public record ActivityResponse(long bookings, long upcoming, double hours, long spentPaise, String favouriteFacility, long favouriteCount, long cancelled) {
}
