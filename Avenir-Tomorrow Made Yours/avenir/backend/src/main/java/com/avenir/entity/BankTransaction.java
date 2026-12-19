package com.avenir.entity;

import jakarta.persistence.*;
import java.math.BigDecimal;
import java.time.LocalDateTime;

/**
 * The record of one money transfer. Stored in the "transactions" table.
 * It is never edited. Whether it is a debit or a credit depends on which
 * account you look from: the source sees DEBIT, the destination CREDIT.
 *
 * Named BankTransaction so it is not confused with @Transactional.
 */
@Entity
@Table(name = "transactions")
public class BankTransaction {

    // Failed transfers are rejected and not saved, so there is only SUCCESS
    public enum Status { SUCCESS }

    // TRANSFER moves money between two accounts. A DEPOSIT has no sender
    // and a WITHDRAWAL has no receiver (the cash side is outside the bank)
    public enum Kind { TRANSFER, DEPOSIT, WITHDRAWAL, CARD_PAYMENT,
        FD_BOOKING, FD_PAYOUT, LOAN_DISBURSAL, LOAN_PAYMENT,
        BILL_PAYMENT, GOAL_DEPOSIT, GOAL_WITHDRAWAL }

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long transactionId;

    private Long fromAccountId; // money leaves this account; empty for a deposit

    private Long toAccountId; // money arrives in this account; empty for a withdrawal

    @Column(nullable = false, precision = 15, scale = 2)
    private BigDecimal amount;

    @Column(nullable = false)
    private LocalDateTime transactionDate;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false)
    private Status status;

    private String description; // optional note from the sender

    @Enumerated(EnumType.STRING)
    private Kind kind; // empty on rows from before deposits existed: they are transfers

    // Required by JPA
    protected BankTransaction() {}

    // Records a completed transfer, stamped with the current time
    public BankTransaction(Long fromAccountId, Long toAccountId,
                           BigDecimal amount, String description) {
        this(fromAccountId, toAccountId, amount, description, Kind.TRANSFER);
    }

    public BankTransaction(Long fromAccountId, Long toAccountId,
                           BigDecimal amount, String description, Kind kind) {
        this.kind = kind;
        this.fromAccountId = fromAccountId;
        this.toAccountId = toAccountId;
        this.amount = amount;
        this.description = description;
        this.transactionDate = LocalDateTime.now();
        this.status = Status.SUCCESS;
    }

    public Long getTransactionId() { return transactionId; }
    public Long getFromAccountId() { return fromAccountId; }
    public Long getToAccountId() { return toAccountId; }
    public BigDecimal getAmount() { return amount; }
    public LocalDateTime getTransactionDate() { return transactionDate; }
    public Status getStatus() { return status; }
    public String getDescription() { return description; }
    public Kind getKind() { return kind == null ? Kind.TRANSFER : kind; }
}
