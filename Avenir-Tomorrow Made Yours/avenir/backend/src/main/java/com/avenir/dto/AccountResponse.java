package com.avenir.dto;

import com.avenir.entity.Account;

import java.math.BigDecimal;

/** The account details sent to the app (without the owner's login data). */
public record AccountResponse(
        Long accountId,
        String accountNumber,
        String accountHolderName,
        String accountType,
        BigDecimal balance,
        String status
) {
    // Builds the response from the database entity
    public static AccountResponse from(Account account) {
        return new AccountResponse(
                account.getAccountId(),
                account.getAccountNumber(),
                account.getAccountHolderName(),
                account.getAccountType().name(),
                account.getBalance(),
                account.getStatus().name());
    }
}
