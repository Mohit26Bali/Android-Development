package com.avenir.dto;

import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;

/** What the app sends to log in. @NotBlank / @Email reject bad input with 400. */
public record LoginRequest(
        @NotBlank @Email String email,
        @NotBlank String password
) {
}
