package com.avenir.dto;

import com.avenir.validation.StrongPassword;
import jakarta.validation.constraints.NotBlank;

/** The old password proves it is really the owner at the keyboard. */
public record ChangePasswordRequest(
        @NotBlank String currentPassword,
        @NotBlank @StrongPassword String newPassword
) {
}
