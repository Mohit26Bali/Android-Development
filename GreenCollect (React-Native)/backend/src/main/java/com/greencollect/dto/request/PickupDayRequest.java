package com.greencollect.dto.request;

import java.time.LocalDate;

import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotNull;

public record PickupDayRequest(
        @NotNull(message = "Choose a date") LocalDate date,
        @NotNull(message = "Choose a collector") Long collectorId,
        @NotNull(message = "Enter the number of places")
        @Min(value = 1, message = "At least 1 place") @Max(value = 200, message = "At most 200 places") Integer capacity) {
}
