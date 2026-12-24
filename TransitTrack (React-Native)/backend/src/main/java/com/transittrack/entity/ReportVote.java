package com.transittrack.entity;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.FetchType;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.Table;
import jakarta.persistence.UniqueConstraint;

/** One phone's opinion about a report. It can be changed, but it only counts once. */
@Entity
@Table(name = "report_votes", uniqueConstraints = @UniqueConstraint(columnNames = {"report_id", "device_key"}))
public class ReportVote {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "report_id", nullable = false)
    private ServiceReport report;

    @Column(name = "device_key", nullable = false, length = 64)
    private String deviceKey;

    @Column(nullable = false)
    // true = "still true", false = "not any more"
    private boolean confirms;

    protected ReportVote() {
    }

    public ReportVote(ServiceReport report, String deviceKey) {
        this.report = report;
        this.deviceKey = deviceKey;
    }

    public boolean isConfirms() { return confirms; }
    public void setConfirms(boolean confirms) { this.confirms = confirms; }
}
