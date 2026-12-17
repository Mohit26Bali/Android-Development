package com.splitmate.splitmate.dto;

import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.Digits;

import java.math.BigDecimal;

// How much to pay. Leave the amount out to pay everything owed.
public record SettleRequest(

        @DecimalMin(value = "0.01", message = "Amount must be greater than zero")
        @Digits(integer = 8, fraction = 2,
                message = "Amount can have at most 2 decimal places")
        BigDecimal amount
) {
}

/*
 * The app sends this JSON (or no body, to pay everything):
 * { "amount": 100 }
 */
