package com.avenir.dto;

import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.Digits;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import java.math.BigDecimal;

/** A purchase with the card (simulated: there is no real shop). */
public record CardPaymentRequest(
        @NotBlank @Size(max = 60) String merchant,
        @NotNull @DecimalMin("0.01") @Digits(integer = 13, fraction = 2) BigDecimal amount,
        boolean online // true for a web shop, false for a tap in a shop
) {
}
