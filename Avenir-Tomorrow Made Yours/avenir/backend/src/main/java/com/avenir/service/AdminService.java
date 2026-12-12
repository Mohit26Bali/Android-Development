package com.avenir.service;

import com.avenir.dto.AccountResponse;
import com.avenir.dto.AdminTransactionResponse;
import com.avenir.dto.CustomerResponse;
import com.avenir.entity.Customer;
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

    public AdminService(CustomerRepository customers, AccountRepository accounts,
                        BankTransactionRepository transactions) {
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

    public List<AdminTransactionResponse> getTransactions() {
        return transactions.findAllByOrderByTransactionDateDesc().stream()
                .map(AdminTransactionResponse::from)
                .toList();
    }
}
