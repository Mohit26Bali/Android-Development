package com.avenir.dto;

import com.avenir.validation.StrongPassword;
import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

/** What the app sends to sign up. The role is never taken from the request. */
public record RegisterRequest(
        @NotBlank @Size(min = 2, max = 60) String name,
        @NotBlank @Email String email,
        // Optional: 7 to 15 digits, with an optional leading +
        @Pattern(regexp = "^$|^\\+?[0-9]{7,15}$", message = "must be 7 to 15 digits") String phone,
        @NotBlank @StrongPassword String password
) {
}
