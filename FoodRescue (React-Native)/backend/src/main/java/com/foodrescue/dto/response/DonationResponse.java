package com.foodrescue.dto.response;

import java.time.LocalDateTime;

import com.foodrescue.entity.Donation;
import com.foodrescue.entity.DonationCategory;
import com.foodrescue.entity.DonationStatus;

public record DonationResponse(
        Long id,
        Long donorId,
        String donorName,
        String title,
        DonationCategory category,
        String description,
        String allergenNote,
        int quantity,
        String unit,
        String pickupLocation,
        LocalDateTime availableUntil,
        DonationStatus status,
        LocalDateTime createdAt,
        String photoUrl) {

    public static DonationResponse from(Donation d) {
        return new DonationResponse(d.getId(), d.getDonor().getId(), d.getDonorName(), d.getTitle(), d.getCategory(),
                d.getDescription(), d.getAllergenNote(), d.getQuantity(), d.getUnit(),
                d.getPickupLocation(), d.getAvailableUntil(), d.getStatus(), d.getCreatedAt(),
                d.isHasPhoto() ? "/api/donations/" + d.getId() + "/photo" : null);
    }
}
