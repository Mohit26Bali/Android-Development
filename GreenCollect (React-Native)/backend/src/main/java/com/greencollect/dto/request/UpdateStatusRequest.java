package com.greencollect.dto.request;

import java.time.LocalDate;

import com.greencollect.entity.CollectionStatus;

import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

/** date only counts when scheduling (default: the date the resident asked for). reference lets a guest cancel. */
public record UpdateStatusRequest(
        @NotNull(message = "Choose a status") CollectionStatus status,
        @Size(max = 300, message = "Note can be at most 300 characters") String note,
        LocalDate date,
        String reference) {
}
