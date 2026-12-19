package com.avenir.dto;

import java.math.BigDecimal;

/** The numbers on the admin's overview. */
public record AdminSummaryResponse(
        long customers,
        long accounts,
        long blockedAccounts,
        BigDecimal totalDeposits,
        long transactions,
        long transactionsToday
) {
}
