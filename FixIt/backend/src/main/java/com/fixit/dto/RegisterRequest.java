package com.fixit.dto;

import jakarta.validation.constraints.*;

/** Self-service sign-up creates a RESIDENT. (Technician accounts are created by the facility team, not through the app.) */
public record RegisterRequest(
        @NotBlank(message = "Name is required") @Size(max = 60, message = "Name is too long") String name,
        @NotBlank(message = "Email is required") @Email(message = "Enter a valid email") String email,
        @NotBlank(message = "Flat number is required") @Size(max = 12, message = "Flat number is too long") String flat,
        @NotBlank(message = "Password is required")
        @Pattern(regexp = "^(?=.*[A-Za-z])(?=.*\\d).{8,}$", message = "Use 8+ characters with a letter and a number") String password) {
}
