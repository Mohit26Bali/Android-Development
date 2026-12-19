package com.avenir.service;

import com.avenir.dto.AccountResponse;
import com.avenir.dto.AdminTransactionResponse;
import com.avenir.dto.CustomerResponse;
import com.avenir.dto.AdminSummaryResponse;
import com.avenir.entity.Account;
import com.avenir.entity.Customer;
import com.avenir.entity.Notification;
import java.time.LocalDate;
import org.springframework.http.HttpStatus;
import org.springframework.web.server.ResponseStatusException;
import com.avenir.repository.AccountRepository;
import com.avenir.repository.BankTransactionRepository;
import com.avenir.repository.CustomerRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

/** Read-only lists for the admin. */
@Service
@Transactional(readOnly = true)
public class AdminService {

    private final CustomerRepository customers;
    private final AccountRepository accounts;
    private final BankTransactionRepository transactions;
    private final NotificationService notifier;

    public AdminService(CustomerRepository customers, AccountRepository accounts,
                        BankTransactionRepository transactions, NotificationService notifier) {
        this.notifier = notifier;
        this.customers = customers;
        this.accounts = accounts;
        this.transactions = transactions;
    }

    public List<CustomerResponse> getCustomers() {
        return customers.findByRole(Customer.Role.CUSTOMER).stream()
                .map(CustomerResponse::from)
                .toList();
    }

    public List<AccountResponse> getAccounts() {
        return accounts.findAll().stream()
                .map(AccountResponse::from)
                .toList();
    }

    public AdminSummaryResponse getSummary() {
        return new AdminSummaryResponse(
                customers.findByRole(Customer.Role.CUSTOMER).size(),
                accounts.count(),
                accounts.countByStatus(Account.Status.BLOCKED),
                accounts.totalBalance(),
                transactions.count(),
                transactions.countByTransactionDateGreaterThanEqual(LocalDate.now().atStartOfDay()));
    }

    // Block or unblock an account. A blocked account cannot send, receive or pay
    @Transactional
    public AccountResponse setBlocked(Long accountId, boolean blocked) {
        Account account = accounts.findById(accountId).orElseThrow(() ->
                new ResponseStatusException(HttpStatus.NOT_FOUND, "Account not found"));
        account.setStatus(blocked ? Account.Status.BLOCKED : Account.Status.ACTIVE);
        notifier.send(account.getCustomer(), Notification.Type.SECURITY,
                blocked ? "Account blocked" : "Account unblocked",
                blocked ? "Your account " + account.getAccountNumber() + " has been blocked by the bank."
                        : "Your account " + account.getAccountNumber() + " is active again.");
        return AccountResponse.from(account);
    }

    public List<AdminTransactionResponse> getTransactions() {
        return transactions.findAllByOrderByTransactionDateDesc().stream()
                .map(AdminTransactionResponse::from)
                .toList();
    }
}
