package com.transittrack.dto.request;

import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;

/** speed 10 means one real second is ten seconds on the route. */
public record StartBusRequest(
        @Min(value = 1, message = "Speed must be 1 to 60") @Max(value = 60, message = "Speed must be 1 to 60")
        Integer speed,
        @Min(value = 0, message = "Lateness must be 0 to 60 minutes")
        @Max(value = 60, message = "Lateness must be 0 to 60 minutes") Integer lateMinutes) {
}
