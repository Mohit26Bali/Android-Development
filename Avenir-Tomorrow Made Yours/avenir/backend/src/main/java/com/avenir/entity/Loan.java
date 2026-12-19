package com.avenir.entity;

import jakarta.persistence.*;
import java.math.BigDecimal;
import java.time.LocalDate;

/** A personal loan, paid back in equal monthly installments. Stored in "loans". */
@Entity
@Table(name = "loans")
public class Loan {

    public enum Status { ACTIVE, CLOSED }

    public enum Type { PERSONAL, HOME, CAR, EDUCATION }

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long loanId;

    @ManyToOne(optional = false, fetch = FetchType.LAZY)
    @JoinColumn(name = "account_id")
    private Account account; // the money arrives here, and installments leave from here

    @Column(nullable = false, precision = 15, scale = 2)
    private BigDecimal principal;

    @Column(nullable = false, precision = 5, scale = 2)
    private BigDecimal ratePercent;

    @Enumerated(EnumType.STRING)
    private Type type; // empty on loans from before types existed: they are personal

    @Column(nullable = false)
    private int months;

    @Column(nullable = false, precision = 15, scale = 2)
    private BigDecimal emi;

    @Column(nullable = false)
    private int paidInstallments;

    @Column(nullable = false)
    private LocalDate startDate;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false)
    private Status status;

    protected Loan() {}

    public Loan(Account account, Type type, BigDecimal principal, BigDecimal ratePercent, int months, BigDecimal emi) {
        this.account = account;
        this.type = type;
        this.principal = principal;
        this.ratePercent = ratePercent;
        this.months = months;
        this.emi = emi;
        this.startDate = LocalDate.now();
        this.status = Status.ACTIVE;
    }

    /** One installment was paid; the loan closes after the last one. */
    public void installmentPaid() {
        paidInstallments++;
        if (paidInstallments >= months) status = Status.CLOSED;
    }

    public Long getLoanId() { return loanId; }
    public Type getType() { return type == null ? Type.PERSONAL : type; }
    public Account getAccount() { return account; }
    public BigDecimal getPrincipal() { return principal; }
    public BigDecimal getRatePercent() { return ratePercent; }
    public int getMonths() { return months; }
    public BigDecimal getEmi() { return emi; }
    public int getPaidInstallments() { return paidInstallments; }
    public LocalDate getStartDate() { return startDate; }
    public Status getStatus() { return status; }
}
