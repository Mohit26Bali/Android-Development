package com.avenir.dto;

import jakarta.validation.constraints.DecimalMax;
import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.Digits;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;
import java.math.BigDecimal;
import java.util.List;

/** Bill payments: the kinds of bill, and a request to pay one. */
public final class BillDtos {

    private BillDtos() {}

    public record Category(String key, String label, String referenceLabel, List<String> providers) {}

    public record Pay(
            @NotNull Long accountId,
            @NotBlank String category,
            @NotBlank String provider,
            // The customer number, phone number or similar, as printed on the bill
            @NotBlank @Pattern(regexp = "^[A-Za-z0-9-]{4,20}$", message = "must be 4 to 20 letters or digits") String reference,
            @NotNull @DecimalMin("0.01") @DecimalMax("50000.00") @Digits(integer = 6, fraction = 2) BigDecimal amount,
            @NotBlank String password
    ) {}
}
