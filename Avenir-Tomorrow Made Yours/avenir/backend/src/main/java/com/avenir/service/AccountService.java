package com.avenir.service;

import com.avenir.dto.AccountResponse;
import com.avenir.dto.BalanceResponse;
import com.avenir.dto.TransactionResponse;
import com.avenir.entity.Account;
import com.avenir.repository.AccountRepository;
import com.avenir.repository.BankTransactionRepository;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.util.List;

/**
 * Account rules. Every method takes the email from the verified token, never
 * from the request, so a customer can only reach their own accounts.
 */
@Service
@Transactional(readOnly = true)
public class AccountService {

    private final AccountRepository accounts;

    private final BankTransactionRepository transactions;

    public AccountService(AccountRepository accounts,
                          BankTransactionRepository transactions) {
        this.accounts = accounts;
        this.transactions = transactions;
    }

    // All accounts of the logged-in customer
    public List<AccountResponse> getMyAccounts(String email) {
        return accounts.findByCustomerEmail(email).stream()
                .map(AccountResponse::from)
                .toList();
    }

    // Details of one account
    public AccountResponse getMyAccount(String email, Long accountId) {
        return AccountResponse.from(findOwned(email, accountId));
    }

    // Balance of one account
    public BalanceResponse getBalance(String email, Long accountId) {
        Account account = findOwned(email, accountId);
        return new BalanceResponse(account.getAccountId(),
                account.getAccountNumber(), account.getBalance());
    }

    // Money sent and received by one account, newest first
    public List<TransactionResponse> getHistory(String email, Long accountId) {
        findOwned(email, accountId); // only the owner may read it

        return transactions
                .findByFromAccountIdOrToAccountIdOrderByTransactionDateDesc(accountId, accountId)
                .stream()
                .map(t -> TransactionResponse.from(t, accountId))
                .toList();
    }

    // Someone else's account gets the same 404 as a missing one,
    // so a customer cannot discover which account ids exist
    private Account findOwned(String email, Long accountId) {
        return accounts.findByAccountIdAndCustomerEmail(accountId, email)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND, "Account not found"));
    }
}
