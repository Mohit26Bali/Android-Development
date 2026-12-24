package com.transittrack.live;

import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.List;
import java.util.Map;
import java.util.Objects;
import java.util.concurrent.ConcurrentHashMap;

import org.springframework.stereotype.Component;

/** The rides being shared right now, in memory only. A restart forgets them; the phones simply send again. */
@Component
public class SharedRides {

    // Two people on one bus never report exactly the same place
    private static final int SAME_BUS_METRES = 400;

    private record Shared(long routeId, RideTracker tracker, boolean simulated) {
    }

    private final Map<Long, Shared> rides = new ConcurrentHashMap<>();

    public RideTracker find(long rideId) {
        Shared shared = rides.get(rideId);
        return shared == null ? null : shared.tracker();
    }

    public void put(long rideId, long routeId, RideTracker tracker, boolean simulated) {
        rides.put(rideId, new Shared(routeId, tracker, simulated));
    }

    /** Forgets a ride at once. Without this, the last sighting fades out like any other. */
    public void remove(long rideId) {
        rides.remove(rideId);
    }

    /** One sighting per bus, however many people on it are sharing. How many is never told to anyone. */
    public List<Sighting> buses(long routeId, RouteProgress route, LocalDateTime now) {
        LocalDateTime oldest = now.minusMinutes((long) ArrivalEstimator.FORGET_MINUTES);
        List<Sighting> newestFirst = rides.values().stream()
                .filter(r -> r.routeId() == routeId)
                .map(r -> r.tracker().sighting(r.simulated()))
                .filter(Objects::nonNull)
                .filter(s -> s.seenAt().isAfter(oldest))
                .sorted(Comparator.comparing(Sighting::seenAt).reversed()).toList();
        List<Sighting> buses = new ArrayList<>();
        for (Sighting s : newestFirst) {
            if (buses.stream().noneMatch(bus -> sameBus(s, bus, route))) {
                buses.add(s);
            }
        }
        return buses;
    }

    // Could the older sighting have become the newer one by driving on?
    private static boolean sameBus(Sighting older, Sighting newer, RouteProgress route) {
        double minutes = ArrivalEstimator.minutesBetween(older.seenAt(), newer.seenAt());
        int reach = route.metresAt(route.minutesAt(older.metres()) + minutes);
        return newer.metres() >= older.metres() - SAME_BUS_METRES && newer.metres() <= reach + SAME_BUS_METRES;
    }

    /** Drops rides nobody has heard from for a long time. */
    public void forgetOld(LocalDateTime now) {
        rides.values().removeIf(r -> r.tracker().offRouteFor(now).toMinutes() > 2 * ArrivalEstimator.FORGET_MINUTES);
    }

    public List<Long> routeIds() {
        return rides.values().stream().map(Shared::routeId).distinct().toList();
    }
}
