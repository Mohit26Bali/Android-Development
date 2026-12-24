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
import jakarta.persistence.UniqueConstraint;

/** One phone's latest answer to "how full is it?" on one route. A new answer replaces the old one. */
@Entity
@Table(name = "crowd_reports", uniqueConstraints = @UniqueConstraint(columnNames = {"route_id", "device_key"}))
public class CrowdReport {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "route_id", nullable = false)
    private BusRoute route;

    @Column(name = "device_key", nullable = false, length = 64)
    private String deviceKey;

    @Enumerated(EnumType.STRING)
    @JdbcTypeCode(SqlTypes.VARCHAR)
    @Column(name = "crowd_level", nullable = false, length = 20)
    private CrowdLevel level;

    @Column(nullable = false)
    private Instant reportedAt;

    protected CrowdReport() {
    }

    public CrowdReport(BusRoute route, String deviceKey) {
        this.route = route;
        this.deviceKey = deviceKey;
    }

    public void say(CrowdLevel level, Instant when) {
        this.level = level;
        this.reportedAt = when;
    }

    public CrowdLevel getLevel() { return level; }
    public Instant getReportedAt() { return reportedAt; }
}
