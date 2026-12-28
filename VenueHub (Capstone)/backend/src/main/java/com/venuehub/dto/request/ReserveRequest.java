package com.venuehub.dto.request;

import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

/**
 * The server takes the member from the login token, so only the slot is needed.
 * slotId is where the booking STARTS; hours (default 1) is how many back-to-back hours, up to the facility's own limit.
 * purposeId (optional) is what the booking is for; it can shorten the allowed hours (never lengthen them).
 * attendees (default 1) may not exceed the facility's capacity; note is optional.
 */
public record ReserveRequest(
        @NotNull(message = "Choose a slot") Long slotId,
        @Min(value = 1, message = "At least 1 hour") @Max(value = 12, message = "At most 12 hours") Integer hours,
        Long purposeId,
        @Min(value = 1, message = "At least 1 person") Integer attendees,
        @Size(max = 200, message = "Note is too long") String note) {
}
