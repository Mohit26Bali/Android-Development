package com.transittrack.entity;

import java.time.LocalTime;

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

/** One daily departure of a route from its first stop. */
@Entity
@Table(name = "trips", uniqueConstraints = @UniqueConstraint(columnNames = {"route_id", "start_time"}))
public class Trip {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "route_id", nullable = false)
    private BusRoute route;

    // Text "HH:mm": a wall-clock time must not be shifted by the UTC setting used for timestamps
    @Column(name = "start_time", nullable = false, length = 5)
    private String startTime;

    protected Trip() {
    }

    public Trip(BusRoute route, LocalTime startTime) {
        this.route = route;
        this.startTime = startTime.toString();
    }

    public Long getId() { return id; }
    public BusRoute getRoute() { return route; }
    public LocalTime getStartTime() { return LocalTime.parse(startTime); }
}
