package com.avenir.entity;

import jakarta.persistence.*;
import java.time.LocalDateTime;

/**
 * A payee a customer has saved, so they need not type the account number
 * every time. Stored in the "beneficiaries" table.
 */
@Entity
@Table(name = "beneficiaries",
        uniqueConstraints = @UniqueConstraint(columnNames = {"customer_id", "accountNumber"}))
public class Beneficiary {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long beneficiaryId;

    @ManyToOne(optional = false, fetch = FetchType.LAZY)
    @JoinColumn(name = "customer_id")
    private Customer customer; // the owner of this saved payee

    @Column(nullable = false)
    private String nickname; // what the owner calls them

    @Column(nullable = false)
    private String accountNumber;

    @Column(nullable = false)
    private String holderName; // the real name on the account

    @Column(nullable = false)
    private LocalDateTime createdAt;

    protected Beneficiary() {}

    public Beneficiary(Customer customer, String nickname, String accountNumber, String holderName) {
        this.customer = customer;
        this.nickname = nickname;
        this.accountNumber = accountNumber;
        this.holderName = holderName;
        this.createdAt = LocalDateTime.now();
    }

    public Long getBeneficiaryId() { return beneficiaryId; }
    public Customer getCustomer() { return customer; }
    public String getNickname() { return nickname; }
    public String getAccountNumber() { return accountNumber; }
    public String getHolderName() { return holderName; }
}
