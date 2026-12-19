package com.avenir.entity;

import jakarta.persistence.*;
import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;

/** Money locked for a number of months at a fixed rate. Stored in "fixed_deposits". */
@Entity
@Table(name = "fixed_deposits")
public class FixedDeposit {

    public enum Status { ACTIVE, CLOSED }

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long depositId;

    @ManyToOne(optional = false, fetch = FetchType.LAZY)
    @JoinColumn(name = "account_id")
    private Account account; // paid from here, and paid back here

    @Column(nullable = false, precision = 15, scale = 2)
    private BigDecimal principal;

    @Column(nullable = false, precision = 5, scale = 2)
    private BigDecimal ratePercent;

    @Column(nullable = false)
    private int months;

    @Column(nullable = false)
    private LocalDate startDate;

    @Column(nullable = false)
    private LocalDate maturityDate;

    @Column(nullable = false, precision = 15, scale = 2)
    private BigDecimal maturityAmount;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false)
    private Status status;

    @Column(precision = 15, scale = 2)
    private BigDecimal payoutAmount; // empty until closed

    private LocalDateTime closedAt;

    protected FixedDeposit() {}

    public FixedDeposit(Account account, BigDecimal principal, BigDecimal ratePercent,
                        int months, BigDecimal maturityAmount) {
        this.account = account;
        this.principal = principal;
        this.ratePercent = ratePercent;
        this.months = months;
        this.startDate = LocalDate.now();
        this.maturityDate = startDate.plusMonths(months);
        this.maturityAmount = maturityAmount;
        this.status = Status.ACTIVE;
    }

    public boolean isMatured() { return !LocalDate.now().isBefore(maturityDate); }

    public void close(BigDecimal payout) {
        this.status = Status.CLOSED;
        this.payoutAmount = payout;
        this.closedAt = LocalDateTime.now();
    }

    public Long getDepositId() { return depositId; }
    public Account getAccount() { return account; }
    public BigDecimal getPrincipal() { return principal; }
    public BigDecimal getRatePercent() { return ratePercent; }
    public int getMonths() { return months; }
    public LocalDate getStartDate() { return startDate; }
    public LocalDate getMaturityDate() { return maturityDate; }
    public BigDecimal getMaturityAmount() { return maturityAmount; }
    public Status getStatus() { return status; }
    public BigDecimal getPayoutAmount() { return payoutAmount; }
}
