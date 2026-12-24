package com.foodrescue.dto.request;

import java.time.LocalDateTime;

import com.foodrescue.entity.DonationCategory;

import jakarta.validation.constraints.Future;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Positive;
import jakarta.validation.constraints.Size;

/** The donor's name is not sent: it comes from the logged-in user's token. */
public record CreateDonationRequest(
        @NotBlank(message = "Food name is required")
        @Size(max = 120, message = "Food name can be at most 120 characters") String title,
        @NotNull(message = "Choose a category") DonationCategory category,
        @NotNull(message = "Quantity is required")
        @Positive(message = "Quantity must be at least 1") Integer quantity,
        @NotBlank(message = "Unit is required (for example kg or trays)")
        @Size(max = 30, message = "Unit can be at most 30 characters") String unit,
        @NotBlank(message = "Pickup location is required")
        @Size(max = 255, message = "Pickup location can be at most 255 characters") String pickupLocation,
        @NotNull(message = "Choose how long the food stays available")
        @Future(message = "The available-until time must be in the future") LocalDateTime availableUntil,
        @Size(max = 1000, message = "Notes can be at most 1000 characters") String description,
        @Size(max = 255, message = "Allergen note can be at most 255 characters") String allergenNote) {
}
