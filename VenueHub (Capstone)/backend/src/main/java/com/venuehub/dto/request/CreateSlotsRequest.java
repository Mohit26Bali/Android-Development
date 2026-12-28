package com.venuehub.dto.request;

import java.time.LocalDate;

import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotNull;

/**
 * Makes slots for a facility, one per slot length inside its opening hours, for `days` days in a row starting at `date`
 * (default 1, at most 120). Days that already have slots are left alone, so it is safe to repeat.
 */
public record CreateSlotsRequest(
        @NotNull(message = "Choose a facility") Long facilityId,
        @NotNull(message = "Choose a date") LocalDate date,
        @Min(value = 1, message = "At least 1 day") @Max(value = 120, message = "At most 120 days") Integer days) {
}
