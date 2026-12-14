package com.avenir.service;

import com.avenir.dto.AccountResponse;
import com.avenir.dto.BalanceResponse;
import com.avenir.dto.TransactionResponse;
import com.avenir.entity.Account;
import com.avenir.entity.Customer;
import com.avenir.repository.AccountRepository;
import com.avenir.repository.BankTransactionRepository;
import com.avenir.repository.CustomerRepository;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.math.BigDecimal;
import java.util.List;
import java.util.concurrent.ThreadLocalRandom;

/**
 * Account rules. Every method takes the email from the verified token, never
 * from the request, so a customer can only reach their own accounts.
 */
@Service
@Transactional(readOnly = true)
public class AccountService {

    private final AccountRepository accounts;

    private final BankTransactionRepository transactions;

    private final CustomerRepository customers;

    public AccountService(AccountRepository accounts,
                          BankTransactionRepository transactions,
                          CustomerRepository customers) {
        this.accounts = accounts;
        this.transactions = transactions;
        this.customers = customers;
    }

    // Opens a new account for the logged-in customer. The owner comes from
    // the token; the number, balance and status are decided by the server
    @Transactional // this one writes, unlike the rest of the class
    public AccountResponse openAccount(String email, Account.Type type) {
        Customer owner = customers.findByEmail(email)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND, "Customer not found"));

        Account account = new Account(newAccountNumber(), type,
                new BigDecimal("0.00"), owner);

        return AccountResponse.from(accounts.save(account));
    }

    // A random 10 digit number that no other account has
    private String newAccountNumber() {
        String number;
        do {
            number = String.valueOf(ThreadLocalRandom.current()
                    .nextLong(1_000_000_000L, 10_000_000_000L));
        } while (accounts.existsByAccountNumber(number));
        return number;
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
