package com.avenir.dto;

import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.Digits;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import java.math.BigDecimal;

/**
 * Add money (deposit) or take money out (withdraw). A withdrawal also needs
 * the password; for a deposit the field is ignored.
 */
public record CashRequest(
        @NotNull @DecimalMin("0.01") @Digits(integer = 13, fraction = 2) BigDecimal amount,
        @Size(max = 100) String description,
        String password
) {
}
