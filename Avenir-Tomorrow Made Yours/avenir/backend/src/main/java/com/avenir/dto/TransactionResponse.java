package com.avenir.dto;

import com.avenir.entity.BankTransaction;

import java.math.BigDecimal;
import java.time.LocalDateTime;

/** One line of an account's history. */
public record TransactionResponse(
        Long transactionId,
        LocalDateTime date,
        BigDecimal amount,
        String type,
        String description,
        String status
) {
    // The same record is a DEBIT for the sender and a CREDIT for the receiver,
    // so the type depends on whose account is being viewed
    public static TransactionResponse from(BankTransaction t, Long viewedAccountId) {
        String type = t.getFromAccountId().equals(viewedAccountId) ? "DEBIT" : "CREDIT";

        return new TransactionResponse(t.getTransactionId(), t.getTransactionDate(),
                t.getAmount(), type, t.getDescription(), t.getStatus().name());
    }
}
