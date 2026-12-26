package com.venuehub.dto.request;

import jakarta.validation.constraints.NotNull;

/** The slot to move the booking to (at the same facility). */
public record RescheduleRequest(@NotNull(message = "Choose a new slot") Long newSlotId) {
}
