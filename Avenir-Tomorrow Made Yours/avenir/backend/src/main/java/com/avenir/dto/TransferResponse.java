package com.avenir.dto;

import java.math.BigDecimal;

/** The confirmation of a successful transfer. */
public record TransferResponse(
        Long transactionId,
        Long fromAccountId,
        Long toAccountId,
        BigDecimal amount,
        String status,
        String message
) {
}
