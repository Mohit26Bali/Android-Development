package com.transittrack.entity;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Table;

@Entity
@Table(name = "bus_routes")
public class BusRoute {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false, unique = true, length = 10)
    private String routeNumber;

    @Column(nullable = false, length = 80)
    private String origin;

    @Column(nullable = false, length = 80)
    private String destination;

    @Column(nullable = false, length = 120)
    private String displayName;

    // Short service label for the card, e.g. "Every 15 min"
    @Column(nullable = false, length = 40)
    private String serviceLabel;

    // The colour of this route everywhere in the app, dark enough for white text. "#0A6F7D"
    @Column(length = 7)
    private String color;

    @Column(nullable = false)
    private boolean active;

    protected BusRoute() {
    }

    public BusRoute(String routeNumber, String origin, String destination, String serviceLabel,
                    String color, boolean active) {
        this.routeNumber = routeNumber;
        this.origin = origin;
        this.destination = destination;
        this.displayName = origin + " to " + destination;
        this.serviceLabel = serviceLabel;
        this.color = color;
        this.active = active;
    }

    public Long getId() { return id; }
    public String getRouteNumber() { return routeNumber; }
    public String getOrigin() { return origin; }
    public String getDestination() { return destination; }
    public String getDisplayName() { return displayName; }
    public String getServiceLabel() { return serviceLabel; }
    public String getColor() { return color; }
    public void setColor(String color) { this.color = color; }
    public boolean isActive() { return active; }
}
