package com.avenir.dto;

import java.math.BigDecimal;

/** Just the balance of one account. */
public record BalanceResponse(
        Long accountId,
        String accountNumber,
        BigDecimal balance
) {
}
