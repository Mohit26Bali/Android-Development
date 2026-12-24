package com.foodrescue.dto.request;

import jakarta.validation.constraints.Size;

/** Optional body for reserving a donation. */
public record ReserveRequest(@Size(max = 255) String pickupNote) {
}
