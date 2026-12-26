package com.venuehub.dto.response;

import java.time.Instant;

import com.venuehub.entity.Reservation;
import com.venuehub.entity.ReservationStatus;

/** memberName is filled only for the admin list; a member never sees another member's name. */
public record ReservationResponse(Long id, Long facilityId, String facilityName, Long slotId, Instant startAt,
                                  Instant endAt, ReservationStatus status, int attendees, String note,
                                  Instant createdAt, Instant cancelledAt, Instant cancelBy, String memberName) {

    public static ReservationResponse from(Reservation r, Instant cancelBy, boolean withMember) {
        return new ReservationResponse(r.getId(), r.getFacility().getId(), r.getFacility().getName(),
                r.getSlot().getId(), r.getSlot().getStartAt(), r.getSlot().getEndAt(), r.getStatus(),
                r.getAttendees(), r.getNote(), r.getCreatedAt(), r.getCancelledAt(), cancelBy,
                withMember ? r.getMember().getName() : null);
    }
}
