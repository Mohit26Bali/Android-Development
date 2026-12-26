package com.venuehub.dto.request;

import java.time.LocalDate;

import jakarta.validation.constraints.NotNull;

/** Makes the day's slots for a facility, one per slot length inside its opening hours. */
public record CreateSlotsRequest(
        @NotNull(message = "Choose a facility") Long facilityId,
        @NotNull(message = "Choose a date") LocalDate date) {
}
