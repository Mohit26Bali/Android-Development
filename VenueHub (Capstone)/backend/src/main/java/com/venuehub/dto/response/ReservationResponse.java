package com.venuehub.dto.response;

import java.time.Instant;

import com.venuehub.entity.Reservation;
import com.venuehub.entity.ReservationStatus;

/**
 * One booking. hours is how many consecutive hours it covers; slotId is the slot where it starts; purpose is what it
 * is for (null when none was chosen). amountPaise is the price in paise (0 = free); payBy is when an unpaid booking
 * (status PENDING_PAYMENT) loses its slot.
 * memberName is filled only for the admin list; a member never sees another member's name. */
public record ReservationResponse(Long id, Long facilityId, String facilityName, Long slotId, int hours,
                                  String purpose, Instant startAt, Instant endAt, ReservationStatus status, int attendees, String note,
                                  Instant createdAt, Instant cancelledAt, Instant cancelBy, String memberName,
                                  long amountPaise, Instant payBy) {

    public static ReservationResponse from(Reservation r, Instant cancelBy, boolean withMember) {
        return new ReservationResponse(r.getId(), r.getFacility().getId(), r.getFacility().getName(),
                r.getFirstSlotId(), r.getHours().size(),
                r.getPurpose() == null ? null : r.getPurpose().getName(), r.getStartAt(), r.getEndAt(), r.getStatus(),
                r.getAttendees(), r.getNote(), r.getCreatedAt(), r.getCancelledAt(), cancelBy,
                withMember ? r.getMember().getName() : null, r.getAmountPaise(), r.getExpiresAt());
    }
}
