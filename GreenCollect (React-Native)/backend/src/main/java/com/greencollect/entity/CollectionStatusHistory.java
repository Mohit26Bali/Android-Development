package com.greencollect.entity;

import java.time.Instant;

import org.hibernate.annotations.JdbcTypeCode;
import org.hibernate.type.SqlTypes;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.FetchType;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.Table;

@Entity
@Table(name = "collection_status_history")
public class CollectionStatusHistory {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "request_id", nullable = false)
    private CollectionRequest request;

    @Enumerated(EnumType.STRING)
    @JdbcTypeCode(SqlTypes.VARCHAR)
    @Column(nullable = false, length = 20)
    private HistoryEvent event;

    // Null on the first row, when the request was made
    @Enumerated(EnumType.STRING)
    @JdbcTypeCode(SqlTypes.VARCHAR)
    @Column(length = 20)
    private CollectionStatus oldStatus;

    @Enumerated(EnumType.STRING)
    @JdbcTypeCode(SqlTypes.VARCHAR)
    @Column(nullable = false, length = 20)
    private CollectionStatus newStatus;

    // Who did it. Null means a guest or the system.
    @Enumerated(EnumType.STRING)
    @JdbcTypeCode(SqlTypes.VARCHAR)
    @Column(length = 20)
    private Role byRole;

    @Column(length = 300)
    private String note;

    @Column(nullable = false)
    private Instant changedAt;

    protected CollectionStatusHistory() {
    }

    public CollectionStatusHistory(CollectionRequest request, HistoryEvent event, CollectionStatus oldStatus,
                                   Role byRole, String note, Instant changedAt) {
        this.request = request;
        this.event = event;
        this.oldStatus = oldStatus;
        this.newStatus = request.getStatus();
        this.byRole = byRole;
        this.note = note;
        this.changedAt = changedAt;
    }

    public HistoryEvent getEvent() { return event; }
    public CollectionStatus getOldStatus() { return oldStatus; }
    public CollectionStatus getNewStatus() { return newStatus; }
    public Role getByRole() { return byRole; }
    public String getNote() { return note; }
    public Instant getChangedAt() { return changedAt; }
}
