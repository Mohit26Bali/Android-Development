package com.venuehub.dto.request;

import java.time.LocalTime;

import com.venuehub.entity.FacilityType;

import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

/** Used by administrators to make or change a facility. "active" is only used when changing. */
public record FacilityRequest(
        @NotBlank(message = "Name is required") @Size(max = 100, message = "Name is too long") String name,
        @NotNull(message = "Choose a type") FacilityType type,
        @NotBlank(message = "Description is required") @Size(max = 500, message = "Description is too long") String description,
        @NotBlank(message = "Location is required") @Size(max = 150, message = "Location is too long") String location,
        @Min(value = 1, message = "Capacity must be at least 1") int capacity,
        @NotBlank(message = "Rules are required") @Size(max = 500, message = "Rules are too long") String rules,
        @Min(value = 1, message = "Longest booking must be at least 1 hour") @Max(value = 12, message = "Longest booking is at most 12 hours") Integer maxHours,
        @Min(value = 0, message = "Price cannot be negative") @Max(value = 100_000_00, message = "Price per hour is too high") Long pricePerHourPaise,
        @NotNull(message = "Opening time is required") LocalTime openingTime,
        @NotNull(message = "Closing time is required") LocalTime closingTime,
        Boolean active) {
}
