package com.queueease.dto;

import com.queueease.entity.ServiceSlot;
import java.time.LocalDateTime;

/** state: AVAILABLE (bookable), BOOKED (taken by someone) or PASSED (start time already gone). */
public record SlotResponse(Long id, LocalDateTime startTime, LocalDateTime endTime, String state) {
    public static SlotResponse of(ServiceSlot s, LocalDateTime now) {
        String state = s.getStatus() == ServiceSlot.Status.BOOKED ? "BOOKED"
                : !s.getStartTime().isAfter(now) ? "PASSED" : "AVAILABLE";
        return new SlotResponse(s.getId(), s.getStartTime(), s.getEndTime(), state);
    }
}
