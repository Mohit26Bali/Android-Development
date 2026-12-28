package com.venuehub.dto.response;

import com.venuehub.entity.BookingPurpose;
import com.venuehub.entity.FacilityType;

/**
 * A booking purpose. For a member choosing at a facility, maxHours is the EFFECTIVE limit there (never above the
 * facility's own). For an administrator it is the purpose's own limit.
 */
public record PurposeResponse(Long id, String name, FacilityType facilityType, int maxHours, boolean active) {

    public static PurposeResponse from(BookingPurpose p, int maxHours) {
        return new PurposeResponse(p.getId(), p.getName(), p.getFacilityType(), maxHours, p.isActive());
    }
}
