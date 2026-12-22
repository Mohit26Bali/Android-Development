package com.queueease.entity;

import jakarta.persistence.*;
import java.time.LocalDateTime;

/** One bookable time window. The unique constraint stops duplicate slot rows for the same provider+start. */
@Entity
@Table(name = "service_slot", uniqueConstraints = @UniqueConstraint(columnNames = {"provider_id", "startTime"}))
public class ServiceSlot {
    public enum Status { AVAILABLE, BOOKED }

    @Id @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;
    @ManyToOne(optional = false, fetch = FetchType.LAZY) @JoinColumn(name = "provider_id")
    private ServiceProvider provider;
    @Column(nullable = false) private LocalDateTime startTime;
    @Column(nullable = false) private LocalDateTime endTime;
    @Enumerated(EnumType.STRING) @Column(nullable = false)
    private Status status = Status.AVAILABLE;

    public ServiceSlot() {}
    public ServiceSlot(ServiceProvider provider, LocalDateTime start, LocalDateTime end) {
        this.provider = provider; this.startTime = start; this.endTime = end;
    }
    public Long getId() { return id; }
    public ServiceProvider getProvider() { return provider; }
    public LocalDateTime getStartTime() { return startTime; }
    public LocalDateTime getEndTime() { return endTime; }
    public Status getStatus() { return status; }
    public void setStatus(Status status) { this.status = status; }
}
