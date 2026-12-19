package com.avenir.entity;

import jakarta.persistence.*;
import java.math.BigDecimal;

/**
 * A bank account. Stored in the "accounts" table.
 * One customer can own many accounts.
 */
@Entity
@Table(name = "accounts")
public class Account {

    public enum Type { SAVINGS, CURRENT }

    // A BLOCKED account cannot send or receive money
    public enum Status { ACTIVE, BLOCKED }

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long accountId;

    @Column(nullable = false, unique = true)
    private String accountNumber;

    @Column(nullable = false)
    private String accountHolderName;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false)
    private Type accountType;

    // BigDecimal keeps money exact; double would cause rounding errors
    @Column(nullable = false, precision = 15, scale = 2)
    private BigDecimal balance;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false)
    private Status status;

    // The owner: creates the customer_id foreign key.
    // LAZY = the customer is loaded only when we ask for it.
    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "customer_id")
    private Customer customer;

    // Required by JPA
    protected Account() {}

    // Opens a new account: it starts ACTIVE and takes the owner's name
    public Account(String accountNumber, Type accountType,
                   BigDecimal balance, Customer customer) {
        this.accountNumber = accountNumber;
        this.accountHolderName = customer.getName();
        this.accountType = accountType;
        this.balance = balance;
        this.status = Status.ACTIVE;
        this.customer = customer;
    }

    public Long getAccountId() { return accountId; }
    public String getAccountNumber() { return accountNumber; }
    public String getAccountHolderName() { return accountHolderName; }
    public Type getAccountType() { return accountType; }
    public BigDecimal getBalance() { return balance; }
    public Status getStatus() { return status; }
    public Customer getCustomer() { return customer; }

    // The only value that changes after creation: a transfer updates it
    public void setBalance(BigDecimal balance) { this.balance = balance; }
    public void setStatus(Status status) { this.status = status; }
}
