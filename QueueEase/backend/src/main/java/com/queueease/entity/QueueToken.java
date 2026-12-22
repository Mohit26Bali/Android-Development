package com.queueease.entity;

import jakarta.persistence.*;
import java.time.LocalDate;
import java.time.LocalDateTime;

/** A walk-in queue token. number is unique per provider per day (enforced by the database). */
@Entity
@Table(name = "queue_token", uniqueConstraints = @UniqueConstraint(columnNames = {"provider_id", "queueDate", "tokenNumber"}))
public class QueueToken {
    public enum Status { ACTIVE, CANCELLED }

    @Id @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;
    @ManyToOne(optional = false, fetch = FetchType.LAZY) @JoinColumn(name = "provider_id")
    private ServiceProvider provider;
    @Column(nullable = false) private LocalDate queueDate;
    @Column(nullable = false) private int tokenNumber;
    @ManyToOne(optional = false, fetch = FetchType.LAZY) @JoinColumn(name = "user_id")
    private AppUser user;
    @Enumerated(EnumType.STRING) @Column(nullable = false) private Status status = Status.ACTIVE;
    @Column(nullable = false, updatable = false) private LocalDateTime issuedAt = LocalDateTime.now();

    public QueueToken() {}
    public Long getId() { return id; }
    public ServiceProvider getProvider() { return provider; }
    public void setProvider(ServiceProvider provider) { this.provider = provider; }
    public LocalDate getQueueDate() { return queueDate; }
    public void setQueueDate(LocalDate queueDate) { this.queueDate = queueDate; }
    public int getTokenNumber() { return tokenNumber; }
    public void setTokenNumber(int tokenNumber) { this.tokenNumber = tokenNumber; }
    public AppUser getUser() { return user; }
    public void setUser(AppUser user) { this.user = user; }
    public Status getStatus() { return status; }
    public void setStatus(Status status) { this.status = status; }
    public LocalDateTime getIssuedAt() { return issuedAt; }
}
