package com.transittrack.entity;

import java.time.Duration;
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
import jakarta.persistence.Index;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.Table;

@Entity
@Table(name = "service_reports", indexes = {
        @Index(columnList = "route_id, created_at"),
        @Index(columnList = "status, created_at")})
public class ServiceReport {

    /** Riders see a report as a live alert for this long. The operator's case never expires. */
    public static final Duration ALERT_LIFETIME = Duration.ofMinutes(60);

    /** The alert ends when this many more riders say "not any more" than "still true". */
    public static final int VOTES_TO_END = 2;

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "route_id", nullable = false)
    private BusRoute route;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "stop_id", nullable = false)
    private BusStop stop;

    @Enumerated(EnumType.STRING)
    @JdbcTypeCode(SqlTypes.VARCHAR)
    @Column(nullable = false, length = 20)
    private IssueType issueType;

    @Column(nullable = false, length = 500)
    private String description;

    // Only for DELAY, and optional even then
    private Integer delayMinutes;

    @Enumerated(EnumType.STRING)
    @JdbcTypeCode(SqlTypes.VARCHAR)
    @Column(nullable = false, length = 20)
    private ReportStatus status = ReportStatus.OPEN;

    // Made by the phone, so sending the same report twice stores it once
    @Column(unique = true, updatable = false, length = 64)
    private String clientKey;

    // Null when a guest reported it. Never shown to other riders.
    @Column(name = "reporter_id")
    private Long reporterId;

    @Column(name = "created_at", nullable = false, updatable = false)
    private Instant createdAt;

    @Column(nullable = false)
    private Instant updatedAt;

    // Riders see the report as an alert until this moment. Every confirmation moves it on.
    private Instant alertUntil;

    @Column(nullable = false)
    private int stillTrueVotes;

    @Column(nullable = false)
    private int noLongerVotes;

    protected ServiceReport() {
    }

    public ServiceReport(BusRoute route, BusStop stop, IssueType issueType, String description,
                         Integer delayMinutes, String clientKey, Instant createdAt) {
        this.route = route;
        this.stop = stop;
        this.issueType = issueType;
        this.description = description;
        this.delayMinutes = delayMinutes;
        this.clientKey = clientKey;
        this.createdAt = createdAt;
        this.updatedAt = createdAt;
        this.alertUntil = createdAt.plus(ALERT_LIFETIME);
    }

    /** Riders voted. Confirming keeps the alert alive; enough riders saying it is over ends it. */
    public void countVotes(int stillTrue, int noLonger, boolean confirmedNow, Instant now) {
        this.stillTrueVotes = stillTrue;
        this.noLongerVotes = noLonger;
        if (confirmedNow) {
            this.alertUntil = now.plus(ALERT_LIFETIME);
        }
        if (noLonger - stillTrue >= VOTES_TO_END) {
            this.alertUntil = now;
        }
    }

    public void moveTo(ReportStatus newStatus, Instant when) {
        this.status = newStatus;
        this.updatedAt = when;
    }

    /** Should waiting riders still see this as an alert? */
    public boolean isCurrent(Instant now) {
        return status != ReportStatus.RESOLVED && alertUntil != null && now.isBefore(alertUntil);
    }

    public void setReporterId(Long reporterId) { this.reporterId = reporterId; }
    public Long getId() { return id; }
    public BusRoute getRoute() { return route; }
    public BusStop getStop() { return stop; }
    public IssueType getIssueType() { return issueType; }
    public String getDescription() { return description; }
    public Integer getDelayMinutes() { return delayMinutes; }
    public ReportStatus getStatus() { return status; }
    public String getClientKey() { return clientKey; }
    public Instant getCreatedAt() { return createdAt; }
    public int getStillTrueVotes() { return stillTrueVotes; }
    public int getNoLongerVotes() { return noLongerVotes; }
    public Instant getUpdatedAt() { return updatedAt; }
}
