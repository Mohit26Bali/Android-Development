package com.queueease.entity;

import jakarta.persistence.*;
import java.time.LocalDate;

/**
 * Today's walk-in queue counters for one provider (one row per provider per day).
 * nowServing = the token currently at the counter; lastIssued = the highest token handed out.
 * People ahead of token N = N - nowServing - 1 (0 ahead and N == nowServing means "it's your turn").
 */
@Entity
@Table(name = "queue_state", uniqueConstraints = @UniqueConstraint(columnNames = {"providerId", "queueDate"}))
public class QueueState {
    @Id @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;
    @Column(nullable = false) private Long providerId;
    @Column(nullable = false) private LocalDate queueDate;
    private int nowServing;
    private int lastIssued;

    public QueueState() {}
    public QueueState(Long providerId, LocalDate queueDate, int nowServing, int lastIssued) {
        this.providerId = providerId; this.queueDate = queueDate; this.nowServing = nowServing; this.lastIssued = lastIssued;
    }
    public Long getId() { return id; }
    public Long getProviderId() { return providerId; }
    public LocalDate getQueueDate() { return queueDate; }
    public int getNowServing() { return nowServing; }
    public void setNowServing(int nowServing) { this.nowServing = nowServing; }
    public int getLastIssued() { return lastIssued; }
    public void setLastIssued(int lastIssued) { this.lastIssued = lastIssued; }
}
