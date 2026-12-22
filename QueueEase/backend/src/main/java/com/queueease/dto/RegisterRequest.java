package com.queueease.dto;

import jakarta.validation.constraints.*;

public record RegisterRequest(
        @NotBlank(message = "Name is required") @Size(max = 60, message = "Name is too long") String name,
        // Indian mobile: 10 digits starting 6-9. The backend enforces it even if the app is bypassed.
        @NotBlank(message = "Mobile number is required")
        @Pattern(regexp = "^[6-9][0-9]{9}$", message = "Enter a valid 10-digit mobile number") String mobile,
        @NotBlank(message = "Password is required")
        @Pattern(regexp = "^(?=.*[A-Za-z])(?=.*\\d).{8,}$", message = "Use 8+ characters with a letter and a number") String password) {
}
