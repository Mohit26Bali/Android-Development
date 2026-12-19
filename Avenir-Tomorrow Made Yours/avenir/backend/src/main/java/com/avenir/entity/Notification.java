package com.avenir.entity;

import jakarta.persistence.*;
import java.time.LocalDateTime;

/**
 * A message for one customer, e.g. "You received 100.00 from Louis".
 * Stored in the "notifications" table. Only its read flag ever changes.
 */
@Entity
@Table(name = "notifications")
public class Notification {

    public enum Type { CREDIT, DEBIT, CARD, SECURITY, INFO }

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long notificationId;

    @ManyToOne(optional = false, fetch = FetchType.LAZY)
    @JoinColumn(name = "customer_id")
    private Customer customer;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false)
    private Type type;

    @Column(nullable = false)
    private String title;

    @Column(nullable = false, length = 300)
    private String message;

    @Column(nullable = false)
    private boolean isRead;

    @Column(nullable = false)
    private LocalDateTime createdAt;

    protected Notification() {}

    public Notification(Customer customer, Type type, String title, String message) {
        this.customer = customer;
        this.type = type;
        this.title = title;
        this.message = message;
        this.createdAt = LocalDateTime.now();
    }

    public Long getNotificationId() { return notificationId; }
    public Type getType() { return type; }
    public String getTitle() { return title; }
    public String getMessage() { return message; }
    public boolean isRead() { return isRead; }
    public LocalDateTime getCreatedAt() { return createdAt; }
    public void markRead() { this.isRead = true; }
}
