package com.transittrack.live;

import java.time.Duration;
import java.time.LocalDateTime;

/**
 * Follows one shared ride. It accepts a position only if it could really be this bus,
 * and remembers just one number: how far along the route the bus is.
 */
public class RideTracker {

    public enum Verdict {
        ON_ROUTE, TOO_VAGUE, OFF_ROUTE, WRONG_WAY, TOO_FAST
    }

    static final double MAX_ACCURACY = 100;
    static final double MAX_OFF_ROUTE = 60;
    static final double MAX_BACKWARDS = 150;
    static final double MAX_SPEED = 25; // metres per second, 90 km/h
    static final double JITTER = 80;

    private final RouteProgress route;
    private final RoutePath path;
    private final double maxSpeed;

    private Double metres;
    private LocalDateTime seenAt;
    private LocalDateTime lastOnRoute;
    private double visibleFrom;
    private LocalDateTime plannedStart;

    /** speedUp is 1 for a real bus; a simulated ride may move faster. */
    public RideTracker(RouteProgress route, RoutePath path, LocalDateTime startedAt, int speedUp) {
        this.route = route;
        this.path = path;
        this.maxSpeed = MAX_SPEED * speedUp;
        this.lastOnRoute = startedAt;
    }

    public synchronized Verdict accept(double latitude, double longitude, double accuracy, LocalDateTime when) {
        if (accuracy > MAX_ACCURACY) {
            return Verdict.TOO_VAGUE;
        }
        RoutePath.Match match = metres == null ? path.match(latitude, longitude)
                : path.match(latitude, longitude, expectedAt(when), metres - JITTER);
        if (match.offRoute() > Math.max(MAX_OFF_ROUTE, accuracy)) {
            return Verdict.OFF_ROUTE;
        }
        if (metres == null) {
            metres = match.metres();
            // Hidden until the bus has passed the next stop: standing next to the road is not a bus,
            // and nobody should see where exactly somebody got on
            visibleFrom = route.points().stream().mapToInt(StopPoint::metresFromStart)
                    .filter(m -> m > metres + JITTER).findFirst().orElse(route.totalMetres());
        } else {
            double moved = match.metres() - metres;
            double seconds = Math.max(0, Duration.between(seenAt, when).toMillis() / 1000.0);
            if (moved < -MAX_BACKWARDS) {
                return Verdict.WRONG_WAY;
            }
            if (moved > seconds * maxSpeed + JITTER) {
                return Verdict.TOO_FAST;
            }
            metres = Math.max(metres, match.metres()); // GPS wobbles backwards, buses do not
        }
        seenAt = when;
        lastOnRoute = when;
        return Verdict.ON_ROUTE;
    }

    // Where a bus driving to plan would be by now
    private double expectedAt(LocalDateTime when) {
        double minutes = Math.max(0, Duration.between(seenAt, when).toMillis() / 60_000.0);
        return route.metresAt(route.minutesAt(metres) + minutes);
    }

    public synchronized boolean isVisible() {
        return metres != null && metres >= visibleFrom;
    }

    /** The stop after which others can see the bus, or null before the first good position. */
    public synchronized StopPoint visibleAfter() {
        return metres == null ? null : route.points().stream()
                .filter(p -> p.metresFromStart() >= visibleFrom).findFirst().orElse(null);
    }

    public synchronized Double metres() {
        return metres;
    }

    public synchronized Duration offRouteFor(LocalDateTime now) {
        return Duration.between(lastOnRoute, now);
    }

    public synchronized LocalDateTime plannedStart() {
        return plannedStart;
    }

    public synchronized void setPlannedStart(LocalDateTime plannedStart) {
        this.plannedStart = plannedStart;
    }

    /** What others may know: null while hidden. */
    public synchronized Sighting sighting(boolean simulated) {
        return isVisible() ? new Sighting(plannedStart, (int) Math.round(metres), seenAt, simulated) : null;
    }
}
