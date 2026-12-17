package com.splitmate.splitmate.dto;

import com.splitmate.splitmate.entity.Category;
import com.splitmate.splitmate.entity.SplitType;
import jakarta.validation.Valid;
import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.Digits;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.PastOrPresent;
import jakarta.validation.constraints.Size;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;

public record ExpenseRequest(

        // Must contain a description for the expense.
        @NotBlank(message = "Description is required")
        @Size(max = 255, message = "Description is too long")
        String description,

        // Must be positive and have no more than two decimal places.
        @NotNull(message = "Amount is required")
        @DecimalMin(value = "0.01", message = "Amount must be greater than zero")
        @Digits(integer = 8, fraction = 2,
                message = "Amount can have at most 2 decimal places")
        BigDecimal amount,

        // Member who paid the full expense.
        @NotNull(message = "Payer is required")
        Long paidByMemberId,

        // Calendar date on which the expense occurred.
        @NotNull(message = "Date is required")
        @PastOrPresent(message = "Date cannot be in the future")
        LocalDate expenseDate,

        // What it was for. Left out means OTHER.
        Category category,

        // How it is divided. Left out means EQUAL.
        SplitType splitType,

        // EQUAL: the members who share it (at least two).
        List<Long> participantIds,

        // EXACT, PERCENT or SHARES: each member and their value (at least two).
        @Valid
        List<Split> splits
) {

    // One person's part: an amount, a percentage or a number of shares,
    // depending on the split type
    public record Split(
            @NotNull(message = "Choose who shares the expense")
            Long memberId,

            @NotNull(message = "Enter a number for every person")
            @DecimalMin(value = "0.01", message = "Each person needs a number above zero")
            @Digits(integer = 8, fraction = 2,
                    message = "Numbers can have at most 2 decimal places")
            BigDecimal value
    ) {
    }
}

/*
 * The app sends this JSON (this DTO is a request, not a response):
 * {
 *   "description": "Groceries",
 *   "amount": 300.00,
 *   "paidByMemberId": 1,
 *   "expenseDate": "2026-12-16",
 *   "participantIds": [1, 2, 3]
 * }
 *
 * An unequal split sends splitType and splits instead of participantIds:
 * {
 *   "description": "Dinner", "amount": 100, "paidByMemberId": 1,
 *   "expenseDate": "2026-12-16",
 *   "splitType": "PERCENT",
 *   "splits": [ { "memberId": 1, "value": 60 }, { "memberId": 2, "value": 40 } ]
 * }
 */
