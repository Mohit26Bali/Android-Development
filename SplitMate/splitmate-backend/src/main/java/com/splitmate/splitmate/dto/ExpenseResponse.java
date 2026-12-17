package com.splitmate.splitmate.dto;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;

// What the API sends for one expense
public record ExpenseResponse(
        Long id,
        String description,
        BigDecimal amount,
        // Member who paid the expense.
        Long paidByMemberId,
        // Payer's name, included for display.
        String paidByName,
        LocalDate expenseDate,
        // Each entry shows one participant's allocated amount.
        List<Share> shares,
        boolean settlement,
        // EQUAL, EXACT, PERCENT or SHARES
        String splitType,
        // true if it was changed after being saved
        boolean edited,
        // FOOD, RENT, TRAVEL and so on
        String category
) {

    // One participant's part of the expense
    public record Share(
            Long memberId,
            String memberName,
            BigDecimal shareAmount
    ) {
    }
}







/*
 * Returns this JSON:
 * {
 *   "id": 1,
 *   "description": "Groceries",
 *   "amount": 300.00,
 *   "paidByMemberId": 1,
 *   "paidByName": "Mohit Bali",
 *   "expenseDate": "2026-12-16",
 *   "shares": [
 *     { "memberId": 1, "memberName": "Mohit Bali", "shareAmount": 100.00 },
 *     { "memberId": 2, "memberName": "Rahul Bhat", "shareAmount": 100.00 },
 *     { "memberId": 3, "memberName": "Abhinandan Rai", "shareAmount": 100.00 }
 *   ]
 * }
 */
