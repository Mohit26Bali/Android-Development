package com.avenir.entity;

import jakarta.persistence.*;
import java.time.LocalDateTime;

/** A message a customer sent to the bank's support team. Stored in "support_tickets". */
@Entity
@Table(name = "support_tickets")
public class SupportTicket {

    public enum Status { OPEN, RESOLVED }

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long ticketId;

    @ManyToOne(optional = false, fetch = FetchType.LAZY)
    @JoinColumn(name = "customer_id")
    private Customer customer;

    @Column(nullable = false)
    private String category; // GENERAL, CARD, ACCOUNT, PAYMENT, LOAN or OTHER

    @Column(nullable = false)
    private String subject;

    @Column(nullable = false, length = 1000)
    private String message;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false)
    private Status status;

    @Column(nullable = false)
    private LocalDateTime createdAt;

    protected SupportTicket() {}

    public SupportTicket(Customer customer, String category, String subject, String message) {
        this.customer = customer;
        this.category = category;
        this.subject = subject;
        this.message = message;
        this.status = Status.OPEN;
        this.createdAt = LocalDateTime.now();
    }

    public Long getTicketId() { return ticketId; }
    public Customer getCustomer() { return customer; }
    public String getCategory() { return category; }
    public String getSubject() { return subject; }
    public String getMessage() { return message; }
    public Status getStatus() { return status; }
    public LocalDateTime getCreatedAt() { return createdAt; }
}
