package com.queueease.dto;

import jakarta.validation.constraints.*;

public record BookingRequest(
        @NotNull(message = "Choose a provider") Long providerId,
        @NotNull(message = "Choose a time slot") Long slotId,
        @NotBlank(message = "Name is required") @Size(max = 60, message = "Name is too long") String customerName,
        @NotBlank(message = "Mobile number is required")
        @Pattern(regexp = "^[6-9][0-9]{9}$", message = "Enter a valid 10-digit mobile number") String mobile,
        @Size(max = 300, message = "Note is too long (300 characters max)") String note) {
}
