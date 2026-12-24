package com.transittrack.live;

import java.time.Clock;
import java.time.Duration;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.LocalTime;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.concurrent.ConcurrentHashMap;

import org.springframework.stereotype.Component;

/**
 * Pretend buses for the demo, at most one per route, kept in memory only.
 *
 * A simulated route gets its own faster clock (10x means one real second is ten route seconds), and
 * everything about that route is measured on it. So the whole story, including the bus losing its
 * signal and the app growing less sure, plays out by exactly the same rules as in real life, just sooner.
 */
@Component
public class BusSimulator {

    // How long (route time) a finished bus is kept before the route returns to normal
    private static final int LINGER_MINUTES = 5;

    private record SimBus(LocalDateTime plannedStart, LocalDateTime realStart, LocalDateTime departed,
                          int speed, int routeMinutes, LocalDateTime signalLostAt) {

        LocalDateTime routeTime(LocalDateTime realNow) {
            return departed.plus(Duration.between(realStart, realNow).multipliedBy(speed));
        }

        SimBus withSignalLostAt(LocalDateTime when) {
            return new SimBus(plannedStart, realStart, departed, speed, routeMinutes, when);
        }
    }

    /** The route's own clock and the last sighting of its bus. */
    public record State(LocalDateTime routeTime, Sighting sighting, boolean signalLost, int speed) {
    }

    private final Map<Long, SimBus> buses = new ConcurrentHashMap<>();
    private final Clock clock;

    public BusSimulator(Clock clock) {
        this.clock = clock;
    }

    /** Starts (or restarts) a bus on the trip that best matches the time of day, leaving lateMinutes late. */
    public void start(long routeId, List<LocalTime> tripStarts, int routeMinutes, int speed, int lateMinutes) {
        LocalDateTime now = LocalDateTime.now(clock);
        LocalTime trip = tripStarts.stream().filter(t -> !t.isAfter(now.toLocalTime()))
                .reduce((first, second) -> second).orElse(tripStarts.get(0));
        LocalDateTime planned = LocalDate.now(clock).atTime(trip);
        buses.put(routeId, new SimBus(planned, now, planned.plusMinutes(lateMinutes), speed, routeMinutes, null));
    }

    /** The bus keeps moving, but nobody can see it. False if no bus is running. */
    public boolean loseSignal(long routeId) {
        LocalDateTime now = LocalDateTime.now(clock);
        return buses.computeIfPresent(routeId, (id, bus) ->
                bus.signalLostAt() != null ? bus : bus.withSignalLostAt(bus.routeTime(now))) != null;
    }

    public boolean restoreSignal(long routeId) {
        return buses.computeIfPresent(routeId, (id, bus) -> bus.withSignalLostAt(null)) != null;
    }

    public void stop(long routeId) {
        buses.remove(routeId);
    }

    public boolean isRunning(long routeId) {
        return buses.containsKey(routeId);
    }

    public Optional<State> state(long routeId, RouteProgress route) {
        SimBus bus = buses.get(routeId);
        if (bus == null) {
            return Optional.empty();
        }
        LocalDateTime routeTime = bus.routeTime(LocalDateTime.now(clock));
        if (routeTime.isAfter(bus.departed().plusMinutes((long) bus.routeMinutes() + LINGER_MINUTES))) {
            buses.remove(routeId, bus);
            return Optional.empty();
        }
        LocalDateTime seenAt = bus.signalLostAt() != null ? bus.signalLostAt() : routeTime;
        int metres = route.metresAt(ArrivalEstimator.minutesBetween(bus.departed(), seenAt));
        return Optional.of(new State(routeTime, new Sighting(bus.plannedStart(), metres, seenAt, true),
                bus.signalLostAt() != null, bus.speed()));
    }
}
