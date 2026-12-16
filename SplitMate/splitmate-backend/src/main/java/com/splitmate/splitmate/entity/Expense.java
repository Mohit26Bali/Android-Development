package com.splitmate.splitmate.entity;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import org.hibernate.annotations.ColumnDefault;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;

// One shared expense. Saved in the "expense" table.
@Entity
@Table(name = "expense")
public class Expense {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false)
    private Long groupId;

    @Column(nullable = false)
    private String description;

    // Money: up to 10 digits, 2 of them after the decimal point
    @Column(nullable = false, precision = 10, scale = 2)
    private BigDecimal amount;

    @Column(nullable = false)
    private Long paidByMemberId;

    // The day the money was spent (chosen by the user)
    @Column(nullable = false)
    private LocalDate expenseDate;

    // When the record was saved (set by the backend)
    @Column(nullable = false)
    private LocalDateTime createdAt;

    // true when this row records one member paying another back
    @Column(nullable = false)
    @ColumnDefault("false")
    private boolean settlement;

    protected Expense() {
    }

    public Expense(Long groupId, String description, BigDecimal amount,
                   Long paidByMemberId, LocalDate expenseDate) {
        this.groupId = groupId;
        this.description = description;
        this.amount = amount;
        this.paidByMemberId = paidByMemberId;
        this.expenseDate = expenseDate;
        this.createdAt = LocalDateTime.now();
    }

    public boolean isSettlement() {
        return settlement;
    }

    public void markAsSettlement() {
        this.settlement = true;
    }

    public Long getId() {
        return id;
    }

    public Long getGroupId() {
        return groupId;
    }

    public String getDescription() {
        return description;
    }

    public BigDecimal getAmount() {
        return amount;
    }

    public Long getPaidByMemberId() {
        return paidByMemberId;
    }

    public LocalDate getExpenseDate() {
        return expenseDate;
    }

    public LocalDateTime getCreatedAt() {
        return createdAt;
    }
}
