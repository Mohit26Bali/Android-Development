package com.eventhive.dto.request;

import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

/** Everyone who signs up is a PARTICIPANT. Organisers are never created through the API. */
public record RegisterRequest(
        @NotBlank(message = "Enter your name")
        @Size(max = 60, message = "Name can be at most 60 characters") String name,
        @NotBlank(message = "Enter your email")
        @Email(regexp = ".+@.+\\..+", message = "This is not an email address")
        @Size(max = 120, message = "Email can be at most 120 characters") String email,
        // BCrypt only looks at the first 72 bytes
        @NotNull(message = "Choose a password")
        @Size(min = 8, max = 72, message = "Use 8 to 72 characters")
        @Pattern(regexp = "(?s)(?=.*\\p{L})(?=.*\\d).*", message = "Use at least one letter and one number")
        String password) {

    // Keyboards like to add a space after an email
    public RegisterRequest {
        email = email == null ? null : email.trim();
    }
}
