package com.greencollect.dto.request;

import jakarta.validation.constraints.DecimalMax;
import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

/** roundKey is a random text the phone makes for each round. */
public record PositionRequest(
        @NotNull(message = "Required") @Size(min = 8, max = 64, message = "Must be 8 to 64 characters") String roundKey,
        @NotNull(message = "Required") @DecimalMin(value = "-90", message = "Not a latitude")
        @DecimalMax(value = "90", message = "Not a latitude") Double latitude,
        @NotNull(message = "Required") @DecimalMin(value = "-180", message = "Not a longitude")
        @DecimalMax(value = "180", message = "Not a longitude") Double longitude) {
}
