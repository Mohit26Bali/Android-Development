package com.splitmate.splitmate.entity;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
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

    // how it was divided
    @Enumerated(EnumType.STRING)
    @Column(nullable = false)
    @ColumnDefault("'EQUAL'")
    private SplitType splitType = SplitType.EQUAL;

    // what it was for. Empty only on expenses saved before categories existed;
    // DataSeeder gives those one when the app starts.
    @Enumerated(EnumType.STRING)
    private Category category;

    // when it was last edited; empty if it never was
    private LocalDateTime updatedAt;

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

    // Changes the details of an expense. The payer stays the same.
    public void update(String description, BigDecimal amount,
                       LocalDate expenseDate, SplitType splitType,
                       Category category) {
        this.description = description;
        this.amount = amount;
        this.expenseDate = expenseDate;
        this.splitType = splitType;
        this.category = category;
        this.updatedAt = LocalDateTime.now();
    }

    public boolean isEdited() {
        return updatedAt != null;
    }

    public SplitType getSplitType() {
        return splitType;
    }

    public void setSplitType(SplitType splitType) {
        this.splitType = splitType;
    }

    public boolean isSettlement() {
        return settlement;
    }

    public void markAsSettlement() {
        this.settlement = true;
    }

    public Category getCategory() {
        return category == null ? Category.OTHER : category;
    }

    public boolean hasCategory() {
        return category != null;
    }

    public void setCategory(Category category) {
        this.category = category;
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
