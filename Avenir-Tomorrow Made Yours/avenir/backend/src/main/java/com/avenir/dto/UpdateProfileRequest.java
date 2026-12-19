package com.avenir.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

/** Name and phone can change. The email is the login, so it cannot. */
public record UpdateProfileRequest(
        @NotBlank @Size(min = 2, max = 60) String name,
        @Pattern(regexp = "^$|^\\+?[0-9]{7,15}$", message = "must be 7 to 15 digits") String phone
) {
}
