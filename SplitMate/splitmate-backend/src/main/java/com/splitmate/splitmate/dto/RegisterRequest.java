package com.splitmate.splitmate.dto;

import com.splitmate.splitmate.validation.StrongPassword;
import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

// What the app sends to create an account
public record RegisterRequest(

        @NotBlank(message = "Name is required")
        @Size(max = 100, message = "Name is too long")
        String name,

        @NotBlank(message = "Email is required")
        @Email(message = "Enter a valid email")
        @Size(max = 255, message = "Email is too long")
        String email,

        @NotBlank(message = "Password is required")
        @StrongPassword
        String password
) {
}

/*
 * The app sends this JSON:
 * { "name": "Asha Rao", "email": "asha@example.com", "password": "Strong@123" }
 */
