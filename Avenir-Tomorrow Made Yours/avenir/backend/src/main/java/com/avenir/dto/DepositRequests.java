package com.avenir.dto;

import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.Digits;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import java.math.BigDecimal;

/** The requests for fixed deposits and loans. Each needs the password again. */
public final class DepositRequests {

    private DepositRequests() {}

    public record OpenDeposit(
            @NotNull Long accountId,
            @NotNull @DecimalMin("1000.00") @Digits(integer = 13, fraction = 2) BigDecimal amount,
            @NotNull Integer months,
            @NotBlank String password
    ) {}

    public record ApplyLoan(
            @NotNull Long accountId,
            String type, // PERSONAL, HOME, CAR or EDUCATION; empty means PERSONAL
            @NotNull @DecimalMin("1000.00") @Digits(integer = 13, fraction = 2) BigDecimal amount,
            @NotNull Integer months
    ) {}

    public record PayInstallment(@NotBlank String password) {}
}
