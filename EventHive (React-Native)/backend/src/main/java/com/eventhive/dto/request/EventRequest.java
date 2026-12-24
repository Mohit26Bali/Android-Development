package com.eventhive.dto.request;

import java.time.Instant;

import com.eventhive.entity.EventCategory;

import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Positive;
import jakarta.validation.constraints.Size;

/** Creating an event, or changing one: always the whole event. */
public record EventRequest(
        @NotBlank(message = "Give the event a title")
        @Size(max = 100, message = "Title can be at most 100 characters") String title,
        @NotNull(message = "Choose a category") EventCategory category,
        @Size(max = 2000, message = "Description can be at most 2000 characters") String description,
        @NotBlank(message = "Say where it is")
        @Size(max = 120, message = "Venue can be at most 120 characters") String venue,
        @NotNull(message = "Choose when it starts") Instant startTime,
        @NotNull(message = "Choose when it ends") Instant endTime,
        @NotNull(message = "Enter the number of seats")
        @Positive(message = "There must be at least one seat")
        @Max(value = 1000, message = "At most 1000 seats") Integer capacity) {
}
