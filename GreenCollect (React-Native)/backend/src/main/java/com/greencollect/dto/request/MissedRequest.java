package com.greencollect.dto.request;

import java.time.LocalDate;

import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

public record MissedRequest(
        @NotNull(message = "Choose a new date") LocalDate newDate,
        @Size(max = 200, message = "Note can be at most 200 characters") String note) {
}
