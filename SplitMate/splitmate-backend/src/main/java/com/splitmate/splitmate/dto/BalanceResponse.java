package com.splitmate.splitmate.dto;

import java.math.BigDecimal;

// One member's balance.
// totalPaid and totalShare are purchases only.
// balance = totalPaid - totalShare + paidBack - received
//   positive: the member gets money back
//   negative: the member owes money
public record BalanceResponse(
        Long memberId,
        String memberName,
        // Total amount this member paid for group expenses.
        BigDecimal totalPaid,
        // Total amount allocated to this member's shares.
        BigDecimal totalShare,
        // Payments this member made to others.
        BigDecimal paidBack,
        // Payments others made to this member.
        BigDecimal received,
        // Positive means owed money; negative means owing.
        BigDecimal balance
) {
}

/*
 * Returns this JSON:
 * {
 *   "memberId": 2,
 *   "memberName": "Rahul Bhat",
 *   "totalPaid": 90.00,
 *   "totalShare": 145.00,
 *   "paidBack": 0,
 *   "received": 0,
 *   "balance": -55.00
 * }
 */
