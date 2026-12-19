package com.avenir.service;

import com.avenir.entity.Account;
import com.avenir.repository.AccountRepository;
import com.avenir.repository.BankTransactionRepository;
import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.web.server.ResponseStatusException;

/** The spending limits. Money sent or withdrawn today counts towards the daily one. */
@Service
public class LimitService {

    public static final BigDecimal DAILY_OUTGOING = new BigDecimal("100000.00");
    public static final BigDecimal MAX_DEPOSIT = new BigDecimal("100000.00");

    private final AccountRepository accounts;
    private final BankTransactionRepository transactions;

    public LimitService(AccountRepository accounts, BankTransactionRepository transactions) {
        this.accounts = accounts;
        this.transactions = transactions;
    }

    /** Refuses the amount if it would take the customer over today's limit. */
    public void checkDailyOutgoing(String email, BigDecimal amount) {
        List<Long> ids = accounts.findByCustomerEmail(email).stream()
                .map(Account::getAccountId).toList();
        BigDecimal used = ids.isEmpty() ? BigDecimal.ZERO
                : transactions.sumSentSince(ids, LocalDate.now().atStartOfDay());

        if (used.add(amount).compareTo(DAILY_OUTGOING) > 0) {
            BigDecimal left = DAILY_OUTGOING.subtract(used).max(BigDecimal.ZERO);
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST,
                    "Daily limit of " + DAILY_OUTGOING.toPlainString()
                            + " reached. You can still send " + left.toPlainString() + " today");
        }
    }

    public void checkDeposit(BigDecimal amount) {
        if (amount.compareTo(MAX_DEPOSIT) > 0) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST,
                    "One deposit can be at most " + MAX_DEPOSIT.toPlainString());
        }
    }
}
