package com.venuehub.dto.response;

import java.time.Instant;

/**
 * One hour of a facility as the administrator sees it. state is FREE, BOOKED, BLOCKED, CLOSED or PAST. For a booked hour,
 * reservationId, memberName and reservationStatus say who holds it; for a blocked one, blockReason says why.
 * (A member never sees any of this: the member's availability list only has the free hours.)
 */
public record AdminSlotResponse(Long id, Instant startAt, Instant endAt, String state, Long reservationId,
                                String memberName, String reservationStatus, String blockReason) {
}
