package com.venuehub.dto.request;

import com.venuehub.entity.FacilityType;

import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

/** Used by administrators to make or change a booking purpose. facilityType empty = any facility. "active" is only used when changing. */
public record PurposeRequest(
        @NotBlank(message = "Name is required") @Size(max = 60, message = "Name is too long") String name,
        FacilityType facilityType,
        @Min(value = 1, message = "Longest booking must be at least 1 hour") @Max(value = 12, message = "Longest booking is at most 12 hours") int maxHours,
        Boolean active) {
}
