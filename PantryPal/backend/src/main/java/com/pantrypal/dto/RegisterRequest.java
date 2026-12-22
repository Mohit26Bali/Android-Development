package com.pantrypal.dto;

import jakarta.validation.constraints.*;

public record RegisterRequest(
        @NotBlank(message = "Name is required") @Size(max = 60, message = "Name is too long") String name,
        @NotBlank(message = "Email is required") @Email(message = "Enter a valid email") String email,
        // At least 8 characters with a letter and a digit. Backend enforces it even if the app is bypassed.
        @NotBlank(message = "Password is required")
        @Pattern(regexp = "^(?=.*[A-Za-z])(?=.*\\d).{8,}$", message = "Use 8+ characters with a letter and a number") String password) {
}
