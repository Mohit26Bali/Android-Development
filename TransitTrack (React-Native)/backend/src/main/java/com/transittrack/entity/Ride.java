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
import jakarta.persistence.Index;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.Table;

/**
 * One "I'm on board". It deliberately has no positions: where the bus was is kept in memory only,
 * so nobody can later look up where a person went.
 */
@Entity
@Table(name = "rides", indexes = @Index(columnList = "user_id, ended_at"))
public class Ride {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "user_id", nullable = false)
    private AppUser user;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "route_id", nullable = false)
    private BusRoute route;

    // Where the rider gets off: sharing stops there by itself
    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "until_stop_id", nullable = false)
    private BusStop untilStop;

    // Positions made up by the app for a demo
    @Column(nullable = false)
    private boolean simulated;

    // Did anyone waiting get to see this bus because of it?
    @Column(nullable = false)
    private boolean helped;

    @Column(nullable = false, updatable = false)
    private Instant startedAt;

    @Column(name = "ended_at")
    private Instant endedAt;

    @Enumerated(EnumType.STRING)
    @JdbcTypeCode(SqlTypes.VARCHAR)
    @Column(length = 20)
    private RideEnd endReason;

    protected Ride() {
    }

    public Ride(AppUser user, BusRoute route, BusStop untilStop, boolean simulated, Instant startedAt) {
        this.user = user;
        this.route = route;
        this.untilStop = untilStop;
        this.simulated = simulated;
        this.startedAt = startedAt;
    }

    public void end(RideEnd reason, Instant when) {
        if (endedAt == null) {
            this.endReason = reason;
            this.endedAt = when;
        }
    }

    public void markHelped() { this.helped = true; }

    public Long getId() { return id; }
    public BusRoute getRoute() { return route; }
    public BusStop getUntilStop() { return untilStop; }
    public boolean isSimulated() { return simulated; }
    public boolean isHelped() { return helped; }
    public Instant getStartedAt() { return startedAt; }
    public Instant getEndedAt() { return endedAt; }
    public RideEnd getEndReason() { return endReason; }
}
