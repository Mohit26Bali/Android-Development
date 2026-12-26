package com.venuehub.dto.request;

import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

/**
 * The server takes the member from the login token, so only the slot is needed.
 * attendees (default 1) may not exceed the facility's capacity; note is optional.
 */
public record ReserveRequest(
        @NotNull(message = "Choose a slot") Long slotId,
        @Min(value = 1, message = "At least 1 person") Integer attendees,
        @Size(max = 200, message = "Note is too long") String note) {
}
