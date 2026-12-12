package com.avenir.dto;

import com.avenir.entity.BankTransaction;

import java.math.BigDecimal;
import java.time.LocalDateTime;

/** A transaction as the admin sees it: both sides, no debit or credit. */
public record AdminTransactionResponse(
        Long transactionId,
        Long fromAccountId,
        Long toAccountId,
        BigDecimal amount,
        LocalDateTime date,
        String description,
        String status
) {
    public static AdminTransactionResponse from(BankTransaction t) {
        return new AdminTransactionResponse(t.getTransactionId(), t.getFromAccountId(),
                t.getToAccountId(), t.getAmount(), t.getTransactionDate(),
                t.getDescription(), t.getStatus().name());
    }
}
