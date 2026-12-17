package com.splitmate.splitmate.dto;

import java.math.BigDecimal;
import java.util.List;

// Spending figures for the charts. Payments between members are not counted.
public record AnalyticsResponse(
        // Everything that was bought
        BigDecimal total,
        // Group view: how much each member paid
        List<MemberSpend> paid,
        // Group view: how much each member used (their shares)
        List<MemberSpend> used,
        // Personal view, for whoever is logged in: what each expense cost them
        BigDecimal myShareTotal,
        List<ExpenseSpend> myShare,
        // Personal view: the expenses they paid
        BigDecimal myPaidTotal,
        List<ExpenseSpend> myPaid,
        // By category: the whole group, and just the logged-in person's share
        List<CategorySpend> byCategory,
        List<CategorySpend> myByCategory
) {

    public record MemberSpend(
            Long memberId,
            String memberName,
            BigDecimal amount,
            BigDecimal percent // of the total, one decimal
    ) {
    }

    // One category's slice: FOOD, RENT and so on
    public record CategorySpend(
            String category,
            BigDecimal amount,
            BigDecimal percent // of that chart's total, one decimal
    ) {
    }

    // One slice of a personal chart. The smallest expenses are rolled into one
    // "Others" slice, which has no expenseId.
    public record ExpenseSpend(
            Long expenseId,
            String description,
            BigDecimal amount,
            BigDecimal percent // of that chart's total, one decimal
    ) {
    }
}

/*
 * Returns this JSON (shortened):
 * { "total": 400.00,
 *   "paid": [ { "memberId": 1, "memberName": "Asha", "amount": 300.00, "percent": 75.0 } ],
 *   "used": [ { "memberId": 2, "memberName": "Bilal", "amount": 133.34, "percent": 33.3 } ],
 *   "myShareTotal": 133.34,
 *   "myShare": [ { "expenseId": 5, "description": "Dinner", "amount": 83.34, "percent": 62.5 } ],
 *   "myPaidTotal": 300.00,
 *   "myPaid": [ { "expenseId": 5, "description": "Dinner", "amount": 300.00, "percent": 100.0 } ] }
 */
