package com.avenir.service;

import com.avenir.dto.CashRequest;
import com.avenir.dto.TransactionResponse;
import com.avenir.entity.Account;
import com.avenir.entity.BankTransaction;
import com.avenir.entity.Notification;
import com.avenir.repository.AccountRepository;
import com.avenir.repository.BankTransactionRepository;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

/** Money that enters or leaves the bank: deposits and withdrawals. */
@Service
public class CashService {

    private final AccountRepository accounts;
    private final BankTransactionRepository transactions;
    private final ReauthService reauth;
    private final LimitService limits;
    private final NotificationService notifier;

    public CashService(AccountRepository accounts, BankTransactionRepository transactions,
                       ReauthService reauth, LimitService limits,
                       NotificationService notifier) {
        this.notifier = notifier;
        this.accounts = accounts;
        this.transactions = transactions;
        this.reauth = reauth;
        this.limits = limits;
    }

    @Transactional
    public TransactionResponse deposit(String email, Long accountId, CashRequest request) {
        Account account = lockOwned(email, accountId);
        requireActive(account);
        limits.checkDeposit(request.amount());

        account.setBalance(account.getBalance().add(request.amount()));
        BankTransaction saved = transactions.save(new BankTransaction(
                null, accountId, request.amount(), note(request, "Deposit"),
                BankTransaction.Kind.DEPOSIT));
        notifier.send(account.getCustomer(), Notification.Type.CREDIT, "Money added",
                request.amount().toPlainString() + " deposited into " + account.getAccountNumber());
        return TransactionResponse.from(saved, accountId, null);
    }

    @Transactional
    public TransactionResponse withdraw(String email, Long accountId, CashRequest request) {
        Account account = lockOwned(email, accountId);
        requireActive(account);

        reauth.verify(account.getCustomer(), request.password());
        limits.checkDailyOutgoing(email, request.amount());
        if (account.getBalance().compareTo(request.amount()) < 0) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Insufficient balance");
        }

        account.setBalance(account.getBalance().subtract(request.amount()));
        BankTransaction saved = transactions.save(new BankTransaction(
                accountId, null, request.amount(), note(request, "Withdrawal"),
                BankTransaction.Kind.WITHDRAWAL));
        notifier.send(account.getCustomer(), Notification.Type.DEBIT, "Cash withdrawn",
                request.amount().toPlainString() + " withdrawn from " + account.getAccountNumber());
        return TransactionResponse.from(saved, accountId, null);
    }

    // Locks the row so two requests cannot both spend the same money
    private Account lockOwned(String email, Long accountId) {
        Account account = accounts.findByIdForUpdate(accountId).orElseThrow(this::notFound);
        if (!account.getCustomer().getEmail().equals(email)) throw notFound();
        return account;
    }

    private void requireActive(Account account) {
        if (account.getStatus() != Account.Status.ACTIVE) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "This account is not active");
        }
    }

    private String note(CashRequest request, String fallback) {
        return request.description() == null || request.description().isBlank()
                ? fallback : request.description().trim();
    }

    private ResponseStatusException notFound() {
        return new ResponseStatusException(HttpStatus.NOT_FOUND, "Account not found");
    }
}
