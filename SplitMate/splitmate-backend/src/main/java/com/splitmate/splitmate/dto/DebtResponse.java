package com.splitmate.splitmate.dto;

import java.math.BigDecimal;

// One payment that helps settle the group: "from" should pay "to" this amount
public record DebtResponse(
        Long fromMemberId,
        String fromName,
        Long toMemberId,
        String toName,
        BigDecimal amount
) {
}

/*
 * Returns this JSON:
 * { "fromMemberId": 2, "fromName": "Rahul Bhat",
 *   "toMemberId": 1,   "toName": "Mohit Bali", "amount": 250.00 }
 */
