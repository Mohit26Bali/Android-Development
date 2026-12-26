package com.venuehub.dto.request;

import java.time.Instant;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

public record BlockRequest(
        @NotNull(message = "Choose a facility") Long facilityId,
        @NotNull(message = "Start time is required") Instant startAt,
        @NotNull(message = "End time is required") Instant endAt,
        @NotBlank(message = "Give a reason") @Size(max = 200, message = "Reason is too long") String reason) {
}
