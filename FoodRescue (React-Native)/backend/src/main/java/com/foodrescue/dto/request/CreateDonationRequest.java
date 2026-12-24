package com.foodrescue.dto.request;

import java.time.LocalDateTime;

import com.foodrescue.entity.DonationCategory;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Positive;
import jakarta.validation.constraints.Size;
import jakarta.validation.constraints.Future;

/** The donor's name is not sent: it comes from the logged-in user's token. */
public record CreateDonationRequest(
        @NotBlank @Size(max = 120) String title,
        @NotNull DonationCategory category,
        @NotNull @Positive Integer quantity,
        @NotBlank @Size(max = 30) String unit,
        @NotBlank @Size(max = 255) String pickupLocation,
        @NotNull @Future LocalDateTime availableUntil,
        @Size(max = 1000) String description,
        @Size(max = 255) String allergenNote) {
}
