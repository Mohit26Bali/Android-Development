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
        String status,
        String kind,           // TRANSFER, DEPOSIT or WITHDRAWAL
        String otherAccount    // the other side of a transfer; empty for cash
) {
    // The same record is a DEBIT for the sender and a CREDIT for the receiver,
    // so the type depends on whose account is being viewed
    public static TransactionResponse from(BankTransaction t, Long viewedAccountId, String otherAccount) {
        String type = viewedAccountId.equals(t.getFromAccountId()) ? "DEBIT" : "CREDIT";

        return new TransactionResponse(t.getTransactionId(), t.getTransactionDate(),
                t.getAmount(), type, t.getDescription(), t.getStatus().name(),
                t.getKind().name(), otherAccount);
    }
}
