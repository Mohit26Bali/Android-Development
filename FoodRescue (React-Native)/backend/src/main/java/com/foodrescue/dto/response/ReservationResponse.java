package com.foodrescue.dto.response;

import java.time.LocalDateTime;
import java.time.format.DateTimeFormatter;
import java.util.Locale;

import com.foodrescue.entity.Reservation;
import com.foodrescue.entity.ReservationStatus;

public record ReservationResponse(
        Long id,
        String reference,
        ReservationStatus status,
        LocalDateTime reservedAt,
        String pickupNote,
        String pickupInstructions,
        Long organisationId,
        DonationResponse donation) {

    private static final DateTimeFormatter TIME = DateTimeFormatter.ofPattern("d MMM, h:mm a", Locale.ENGLISH);

    public static ReservationResponse from(Reservation r) {
        // e.g. FR-000042: easy to read out at pickup
        String reference = String.format("FR-%06d", r.getId());
        String instructions = "Collect from " + r.getDonation().getPickupLocation()
                + " before " + r.getDonation().getAvailableUntil().format(TIME)
                + ". Quote reference " + reference + " at pickup.";
        return new ReservationResponse(r.getId(), reference, r.getStatus(), r.getReservedAt(),
                r.getPickupNote(), instructions, r.getOrganisation().getId(),
                DonationResponse.from(r.getDonation()));
    }
}
