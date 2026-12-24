package com.campusconnect.dto.request;

import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

import com.campusconnect.entity.ClaimStatus;

public record ReviewRequest(
        @NotNull(message = "Choose APPROVED or REJECTED") ClaimStatus status,
        @Size(max = 300, message = "Use at most 300 characters") String note) {
}
