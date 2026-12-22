package com.pantrypal.entity;

import jakarta.persistence.*;
import java.time.LocalDateTime;

/**
 * One row each time a pantry item is removed ("consumed"). It powers the "saved from waste" stats:
 * removed BEFORE expiry = saved, removed AFTER expiry = wasted.
 */
@Entity
@Table(name = "consumption_log")
public class ConsumptionLog {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false)
    private String itemName;

    private String category;

    /** true = consumed while still good; false = it had already expired. */
    @Column(nullable = false)
    private boolean saved;

    @Column(nullable = false)
    private LocalDateTime consumedAt;

    public ConsumptionLog() {}

    public ConsumptionLog(String itemName, String category, boolean saved, LocalDateTime consumedAt) {
        this.itemName = itemName;
        this.category = category;
        this.saved = saved;
        this.consumedAt = consumedAt;
    }

    public Long getId() { return id; }
    public String getItemName() { return itemName; }
    public String getCategory() { return category; }
    public boolean isSaved() { return saved; }
    public LocalDateTime getConsumedAt() { return consumedAt; }
}
