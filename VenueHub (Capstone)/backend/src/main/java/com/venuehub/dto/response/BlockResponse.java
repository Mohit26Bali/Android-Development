package com.venuehub.dto.response;

import java.time.Instant;

import com.venuehub.entity.FacilityBlock;

public record BlockResponse(Long id, Long facilityId, Instant startAt, Instant endAt, String reason) {

    public static BlockResponse from(FacilityBlock b) {
        return new BlockResponse(b.getId(), b.getFacility().getId(), b.getStartAt(), b.getEndAt(), b.getReason());
    }
}
