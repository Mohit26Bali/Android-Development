package com.venuehub.dto.request;

import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.Size;

/**
 * Changes a booking's details. Anything left out stays as it is.
 * A blank note clears the note.
 */
public record UpdateReservationRequest(
        @Min(value = 1, message = "At least 1 person") Integer attendees,
        @Size(max = 200, message = "Note is too long") String note) {
}
