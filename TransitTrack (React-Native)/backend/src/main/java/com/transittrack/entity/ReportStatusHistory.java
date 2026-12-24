package com.transittrack.entity;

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
@Table(name = "report_status_history")
public class ReportStatusHistory {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "report_id", nullable = false)
    private ServiceReport report;

    // Null on the first row, when the report was created
    @Enumerated(EnumType.STRING)
    @JdbcTypeCode(SqlTypes.VARCHAR)
    @Column(length = 20)
    private ReportStatus oldStatus;

    @Enumerated(EnumType.STRING)
    @JdbcTypeCode(SqlTypes.VARCHAR)
    @Column(nullable = false, length = 20)
    private ReportStatus newStatus;

    @Column(length = 300)
    private String note;

    @Column(nullable = false)
    private Instant changedAt;

    protected ReportStatusHistory() {
    }

    public ReportStatusHistory(ServiceReport report, ReportStatus oldStatus, ReportStatus newStatus,
                               String note, Instant changedAt) {
        this.report = report;
        this.oldStatus = oldStatus;
        this.newStatus = newStatus;
        this.note = note;
        this.changedAt = changedAt;
    }

    public ReportStatus getOldStatus() { return oldStatus; }
    public ReportStatus getNewStatus() { return newStatus; }
    public String getNote() { return note; }
    public Instant getChangedAt() { return changedAt; }
}
