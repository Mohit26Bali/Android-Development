package com.avenir.entity;

import jakarta.persistence.*;
import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;

/**
 * A debit card, one per account. Stored in the "cards" table.
 * The full number is kept, but the API only ever returns the last 4 digits.
 * There is no CVV or PIN: this is a demonstration card.
 */
@Entity
@Table(name = "cards")
public class Card {

    public enum Status { ACTIVE, FROZEN }

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long cardId;

    @OneToOne(optional = false, fetch = FetchType.LAZY)
    @JoinColumn(name = "account_id", unique = true)
    private Account account;

    @Column(nullable = false, unique = true)
    private String cardNumber;

    @Column(nullable = false)
    private String holderName;

    @Column(nullable = false)
    private LocalDate expiry;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false)
    private Status status;

    @Column(nullable = false)
    private boolean onlinePayments;

    @Column(nullable = false, precision = 15, scale = 2)
    private BigDecimal dailyLimit; // most this card may spend in one day

    @Column(nullable = false)
    private LocalDateTime createdAt;

    protected Card() {}

    public Card(Account account, String cardNumber) {
        this.account = account;
        this.cardNumber = cardNumber;
        this.holderName = account.getAccountHolderName().toUpperCase();
        this.expiry = LocalDate.now().plusYears(4);
        this.status = Status.ACTIVE;
        this.onlinePayments = true;
        this.dailyLimit = new BigDecimal("5000.00");
        this.createdAt = LocalDateTime.now();
    }

    public Long getCardId() { return cardId; }
    public Account getAccount() { return account; }
    public String getCardNumber() { return cardNumber; }
    public String getHolderName() { return holderName; }
    public LocalDate getExpiry() { return expiry; }
    public Status getStatus() { return status; }
    public boolean isOnlinePayments() { return onlinePayments; }
    public BigDecimal getDailyLimit() { return dailyLimit; }

    public void setStatus(Status status) { this.status = status; }
    public void setOnlinePayments(boolean onlinePayments) { this.onlinePayments = onlinePayments; }
    public void setDailyLimit(BigDecimal dailyLimit) { this.dailyLimit = dailyLimit; }
}
