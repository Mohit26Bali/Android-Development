package com.venuehub.dto.request;

import com.venuehub.validation.StrongPassword;

import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

/** Step 1 of sign-up: just the account. Phone, address and interests come in the next steps. */
public record RegisterRequest(
        @NotBlank(message = "Name is required")
        @Size(min = 2, max = 100, message = "Name must be between 2 and 100 characters") String name,
        @NotBlank(message = "Email is required")
        @Email(message = "Enter a valid email address")
        @Size(max = 150, message = "Email is too long") String email,
        @NotBlank(message = "Password is required") @StrongPassword String password) {
}
