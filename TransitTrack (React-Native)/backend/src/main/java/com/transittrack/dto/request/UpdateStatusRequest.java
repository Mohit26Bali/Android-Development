package com.transittrack.dto.request;

import com.transittrack.entity.ReportStatus;

import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

public record UpdateStatusRequest(
        @NotNull(message = "Choose the new status") ReportStatus status,
        @Size(max = 300, message = "Note can be at most 300 characters") String note) {
}
