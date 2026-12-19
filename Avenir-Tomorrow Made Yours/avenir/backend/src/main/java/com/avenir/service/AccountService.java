package com.avenir.service;

import com.avenir.dto.AccountResponse;
import com.avenir.dto.BalanceResponse;
import com.avenir.dto.TransactionResponse;
import com.avenir.entity.Account;
import com.avenir.entity.BankTransaction;
import java.time.LocalDate;
import java.util.ArrayList;
import java.util.HashMap;
import java.util.HashSet;
import java.util.Map;
import java.util.Set;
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
    private final CardService cardService;
    private final ReauthService reauth;

    public AccountService(AccountRepository accounts,
                          BankTransactionRepository transactions,
                          CustomerRepository customers, CardService cardService,
                          ReauthService reauth) {
        this.reauth = reauth;
        this.cardService = cardService;
        this.accounts = accounts;
        this.transactions = transactions;
        this.customers = customers;
    }

    // Opens a new account for the logged-in customer. The owner comes from
    // the token; the number, balance and status are decided by the server
    static final int MAX_ACCOUNTS = 5;

    // A customer asking for another account. These checks are what a bank would
    // ask before opening one; the very first account (at sign-up) skips them
    @Transactional
    public AccountResponse openAccount(String email, Account.Type type, String password) {
        Customer customer = customers.findByEmail(email)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Customer not found"));
        reauth.verify(customer, password);

        List<Account> mine = accounts.findByCustomerEmail(email);
        if (mine.size() >= MAX_ACCOUNTS) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST,
                    "You can have at most " + MAX_ACCOUNTS + " accounts");
        }
        if (mine.stream().anyMatch(a -> a.getStatus() != Account.Status.ACTIVE)) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST,
                    "One of your accounts is blocked. Contact the bank before opening another");
        }
        if (type == Account.Type.CURRENT && (customer.getPhone() == null || customer.getPhone().isBlank())) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST,
                    "Add a phone number in your profile before opening a current account");
        }
        return openFirstAccount(email, type);
    }

    // Opens an account with no questions asked. Used for the first account at sign-up
    @Transactional
    public AccountResponse openFirstAccount(String email, Account.Type type) {
        Customer owner = customers.findByEmail(email)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND, "Customer not found"));

        Account account = new Account(newAccountNumber(), type,
                new BigDecimal("0.00"), owner);

        Account saved = accounts.save(account);
        cardService.issueIfMissing(saved); // every account gets a debit card
        return AccountResponse.from(saved);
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

    // Money in and out of one account, newest first. Every filter is optional:
    // type (CREDIT / DEBIT), from / to (whole days, both included), q (a word
    // in the description or the other account number)
    public List<TransactionResponse> getHistory(String email, Long accountId, String type,
                                                LocalDate from, LocalDate to, String q) {
        findOwned(email, accountId); // only the owner may read it

        List<BankTransaction> rows = transactions
                .findByFromAccountIdOrToAccountIdOrderByTransactionDateDesc(accountId, accountId);

        // The other side's account number, looked up in one go
        Set<Long> otherIds = new HashSet<>();
        for (BankTransaction t : rows) {
            Long other = accountId.equals(t.getFromAccountId()) ? t.getToAccountId() : t.getFromAccountId();
            if (other != null) otherIds.add(other);
        }
        Map<Long, String> numbers = new HashMap<>();
        accounts.findAllById(otherIds).forEach(a -> numbers.put(a.getAccountId(), a.getAccountNumber()));

        String word = q == null ? "" : q.trim().toLowerCase();
        List<TransactionResponse> result = new ArrayList<>();
        for (BankTransaction t : rows) {
            Long other = accountId.equals(t.getFromAccountId()) ? t.getToAccountId() : t.getFromAccountId();
            TransactionResponse line = TransactionResponse.from(t, accountId, numbers.get(other));

            LocalDate day = t.getTransactionDate().toLocalDate();
            boolean matches = (type == null || type.isBlank() || line.type().equalsIgnoreCase(type))
                    && (from == null || !day.isBefore(from))
                    && (to == null || !day.isAfter(to))
                    && (word.isEmpty()
                        || (t.getDescription() != null && t.getDescription().toLowerCase().contains(word))
                        || (line.otherAccount() != null && line.otherAccount().contains(word)));
            if (matches) result.add(line);
        }
        return result;
    }

    // Someone else's account gets the same 404 as a missing one,
    // so a customer cannot discover which account ids exist
    private Account findOwned(String email, Long accountId) {
        return accounts.findByAccountIdAndCustomerEmail(accountId, email)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND, "Account not found"));
    }
}
