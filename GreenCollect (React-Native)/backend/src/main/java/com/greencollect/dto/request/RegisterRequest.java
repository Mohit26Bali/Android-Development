package com.greencollect.dto.request;

import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

/** Everyone who signs up is a RESIDENT. Collectors and managers are never created through the API. */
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
        String password,
        @NotNull(message = "Choose your society") Long societyId,
        @NotBlank(message = "Enter your flat, for example B-402")
        @Size(max = 40, message = "Flat can be at most 40 characters") String home,
        @NotBlank(message = "Enter a phone number for the collector")
        @Pattern(regexp = "\\+?[0-9 -]{7,18}", message = "This is not a phone number") String contact) {

    // Keyboards like to add a space after an email
    public RegisterRequest {
        email = email == null ? null : email.trim();
    }
}
