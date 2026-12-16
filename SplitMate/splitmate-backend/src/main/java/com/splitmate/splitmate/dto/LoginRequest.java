package com.splitmate.splitmate.dto;

import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;

// What the app sends to log in
public record LoginRequest(

        // The account email used to sign in.
        @NotBlank(message = "Email is required")
        @Email(message = "Enter a valid email")
        String email,

        // The plain-text password is checked by the authentication service.
        @NotBlank(message = "Password is required")
        String password
) {
}

















/*
 * The app sends this JSON (a request, not a response):
 * {
 *   "email": "mohit.bali@example.com",
 *   "password": "Password@123"
 * }
 */
