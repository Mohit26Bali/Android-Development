package com.venuehub.dto.response;

import java.time.Instant;

import com.venuehub.entity.FacilitySlot;

public record SlotResponse(Long id, Instant startAt, Instant endAt) {

    public static SlotResponse from(FacilitySlot s) {
        return new SlotResponse(s.getId(), s.getStartAt(), s.getEndAt());
    }
}
