package com.venuehub.dto.request;

import com.venuehub.validation.StrongPassword;

import jakarta.validation.constraints.NotBlank;

public record ChangePasswordRequest(
        @NotBlank(message = "Enter your current password") String currentPassword,
        @NotBlank(message = "Enter a new password") @StrongPassword String newPassword) {
}
