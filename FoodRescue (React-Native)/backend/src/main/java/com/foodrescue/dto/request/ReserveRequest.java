package com.foodrescue.dto.request;

import jakarta.validation.constraints.Size;

/** Optional body for reserving a donation. */
public record ReserveRequest(
        @Size(max = 255, message = "Pickup note can be at most 255 characters") String pickupNote) {
}
