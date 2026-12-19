package com.avenir.entity;

import jakarta.persistence.*;
import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;

/** Money set aside for something, e.g. a trip. Stored in "savings_goals". */
@Entity
@Table(name = "savings_goals")
public class SavingsGoal {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long goalId;

    @ManyToOne(optional = false, fetch = FetchType.LAZY)
    @JoinColumn(name = "customer_id")
    private Customer customer;

    @Column(nullable = false)
    private String name;

    @Column(nullable = false)
    private String category; // TRAVEL, EMERGENCY, GADGET, HOME, EDUCATION, OTHER

    @Column(nullable = false, precision = 15, scale = 2)
    private BigDecimal targetAmount;

    @Column(nullable = false, precision = 15, scale = 2)
    private BigDecimal savedAmount;

    private LocalDate deadline; // optional

    @Column(nullable = false)
    private LocalDateTime createdAt;

    protected SavingsGoal() {}

    public SavingsGoal(Customer customer, String name, String category, BigDecimal target, LocalDate deadline) {
        this.customer = customer;
        this.name = name;
        this.category = category;
        this.targetAmount = target;
        this.savedAmount = BigDecimal.ZERO.setScale(2);
        this.deadline = deadline;
        this.createdAt = LocalDateTime.now();
    }

    public boolean isReached() { return savedAmount.compareTo(targetAmount) >= 0; }

    public Long getGoalId() { return goalId; }
    public Customer getCustomer() { return customer; }
    public String getName() { return name; }
    public String getCategory() { return category; }
    public BigDecimal getTargetAmount() { return targetAmount; }
    public BigDecimal getSavedAmount() { return savedAmount; }
    public LocalDate getDeadline() { return deadline; }
    public void setSavedAmount(BigDecimal savedAmount) { this.savedAmount = savedAmount; }
}
