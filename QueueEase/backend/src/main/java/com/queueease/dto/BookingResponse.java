package com.queueease.dto;

import com.queueease.entity.Booking;
import java.time.LocalDateTime;

/** canCancel is decided by the backend: status BOOKED and the appointment has not started yet. */
public record BookingResponse(
        Long id, String reference, String status, Long providerId, String providerName, String providerCategory,
        String providerArea, String providerAddress, String imageSlug, int fee, Long slotId,
        LocalDateTime startTime, LocalDateTime endTime, String customerName, String mobile, String note,
        LocalDateTime createdAt, LocalDateTime cancelledAt, boolean canCancel) {

    public static BookingResponse of(Booking b, LocalDateTime now) {
        var p = b.getProvider();
        var s = b.getSlot();
        boolean can = b.getStatus() == Booking.Status.BOOKED && s.getStartTime().isAfter(now);
        return new BookingResponse(b.getId(), b.getReference(), b.getStatus().name(), p.getId(), p.getName(), p.getCategory(),
                p.getArea(), p.getAddress(), p.getImageSlug(), p.getFee(), s.getId(), s.getStartTime(), s.getEndTime(),
                b.getCustomerName(), b.getMobile(), b.getNote(), b.getCreatedAt(), b.getCancelledAt(), can);
    }
}
