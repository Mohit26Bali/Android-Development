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

/**
 * A stop's place on a route. The brief suggests one plannedTime per stop, but then a route could run
 * only once a day. We store minutes after departure instead; planned time = trip start + these minutes.
 */
@Entity
@Table(name = "route_stops", uniqueConstraints = {
        @UniqueConstraint(columnNames = {"route_id", "sequence_number"}),
        @UniqueConstraint(columnNames = {"route_id", "stop_id"})})
public class RouteStop {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "route_id", nullable = false)
    private BusRoute route;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "stop_id", nullable = false)
    private BusStop stop;

    @Column(name = "sequence_number", nullable = false)
    private int sequenceNumber;

    @Column(nullable = false)
    private int minutesFromStart;

    @Column(nullable = false)
    private int metresFromStart;

    // The road from the previous stop to this one: "latitude,longitude;latitude,longitude;...". Null for the first stop.
    @Column(columnDefinition = "text")
    private String pathToHere;

    protected RouteStop() {
    }

    public RouteStop(BusRoute route, BusStop stop, int sequenceNumber, int minutesFromStart, int metresFromStart) {
        this.route = route;
        this.stop = stop;
        this.sequenceNumber = sequenceNumber;
        this.minutesFromStart = minutesFromStart;
        this.metresFromStart = metresFromStart;
    }

    public void setDistance(int minutesFromStart, int metresFromStart) {
        this.minutesFromStart = minutesFromStart;
        this.metresFromStart = metresFromStart;
    }

    public String getPathToHere() { return pathToHere; }
    public void setPathToHere(String pathToHere) { this.pathToHere = pathToHere; }
    public Long getId() { return id; }
    public BusRoute getRoute() { return route; }
    public BusStop getStop() { return stop; }
    public int getSequenceNumber() { return sequenceNumber; }
    public int getMinutesFromStart() { return minutesFromStart; }
    public int getMetresFromStart() { return metresFromStart; }
}
