package com.carecircle.dto;

import jakarta.validation.constraints.*;

public record LoginRequest(
        @NotNull(message = "Choose who you are") Long memberId,
        @NotBlank(message = "Enter your PIN") @Pattern(regexp = "^\\d{4}$", message = "PIN must be 4 digits") String pin) {
}
