package com.avenir.dto;

import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.Digits;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

import java.math.BigDecimal;

/**
 * A transfer order from the app. The destination is an account NUMBER,
 * because a customer cannot know another person's internal account id.
 */
public record TransferRequest(
        @NotNull Long fromAccountId,
        @NotBlank String toAccountNumber,
        // At least 1 cent, at most 2 decimals
        @NotNull @DecimalMin("0.01") @Digits(integer = 13, fraction = 2) BigDecimal amount,
        @Size(max = 100) String description,
        // The login password again: proof that the owner is at the keyboard
        @NotBlank String password
) {
}
