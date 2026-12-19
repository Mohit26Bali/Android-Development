package com.avenir.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

/** What the app sends to save a payee. The nickname is optional. */
public record BeneficiaryRequest(
        @NotBlank @Pattern(regexp = "^[0-9]{10}$", message = "must be 10 digits") String accountNumber,
        @Size(max = 40) String nickname
) {
}
