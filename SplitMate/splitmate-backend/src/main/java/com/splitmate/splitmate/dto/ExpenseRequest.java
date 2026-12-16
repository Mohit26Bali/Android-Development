package com.splitmate.splitmate.dto;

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

        // Members who share the expense; at least two are required.
        @NotNull(message = "Participants are required")
        @Size(min = 2, message = "Choose at least two participants")
        List<Long> participantIds
) {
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
 */
