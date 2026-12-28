package com.venuehub.dto.request;

import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.Size;

/** A star rating from 1 to 5 and an optional short comment. */
public record ReviewRequest(
        @Min(value = 1, message = "Choose 1 to 5 stars") @Max(value = 5, message = "Choose 1 to 5 stars") int rating,
        @Size(max = 500, message = "Keep the comment under 500 characters") String comment) {
}
