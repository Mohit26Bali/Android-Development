package com.transittrack.live;

import java.time.Duration;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.LocalTime;
import java.util.Comparator;
import java.util.List;
import java.util.Objects;

/**
 * Works out the next arrival at every stop, and how sure we are. Plain Java, no Spring and no database.
 *
 * For each stop, the first rule that applies wins:
 *   1. a bus seen < 1 min ago and still before the stop   -> LIVE, one number
 *   2. seen 1 to 5 min ago                                -> AGEING, a range (it may have moved, or be stuck)
 *   3. seen longer ago, but should still be on its way    -> ESTIMATED
 *   4. no bus, but riders reported a delay in minutes     -> ESTIMATED, timetable + delay
 *   5. nothing known                                      -> SCHEDULED
 */
public class ArrivalEstimator {

    static final double LIVE_MINUTES = 1;
    static final double AGEING_MINUTES = 5;
    // After this long without a sighting we stop guessing where that bus is
    static final double FORGET_MINUTES = 30;
    // A delay reported now says nothing about buses planned much later
    static final long DELAY_APPLIES_WITHIN_MINUTES = 60;

    public List<Arrival> estimate(RouteProgress route, List<LocalTime> tripStarts, LocalDateTime now,
                                  List<Sighting> buses, Integer reportedDelay) {
        return route.points().stream()
                .map(stop -> next(stop, route, tripStarts, now, buses, reportedDelay))
                .toList();
    }

    private Arrival next(StopPoint stop, RouteProgress route, List<LocalTime> tripStarts, LocalDateTime now,
                         List<Sighting> buses, Integer reportedDelay) {
        Arrival nearest = buses.stream()
                .map(bus -> fromSighting(stop, route, now, bus))
                .filter(Objects::nonNull)
                .min(Comparator.comparing(Arrival::minMinutes)).orElse(null);
        if (nearest != null) {
            return nearest;
        }
        // Every bus we know of has passed: the next one is a later departure than all of theirs
        LocalDateTime afterTrip = buses.stream().map(Sighting::plannedStart).max(Comparator.naturalOrder()).orElse(null);
        return fromTimetable(stop, tripStarts, now, afterTrip, reportedDelay);
    }

    /** Null when that bus has already passed the stop, or was seen too long ago to say. */
    private Arrival fromSighting(StopPoint stop, RouteProgress route, LocalDateTime now, Sighting sighting) {
        double age = minutesBetween(sighting.seenAt(), now);
        double toGo = stop.minutesFromStart() - route.minutesAt(sighting.metres());
        if (toGo < 0 || age > FORGET_MINUTES) {
            return null;
        }
        LocalDateTime planned = sighting.plannedStart().plusMinutes(stop.minutesFromStart());
        int ifItKeptMoving = wholeMinutes(toGo - age);
        if (age < LIVE_MINUTES) {
            return new Arrival(stop.sequence(), planned, Confidence.LIVE, ifItKeptMoving, ifItKeptMoving);
        }
        if (age <= AGEING_MINUTES) {
            int ifItIsStuck = wholeMinutes(toGo);
            return new Arrival(stop.sequence(), planned, Confidence.AGEING, ifItKeptMoving, ifItIsStuck);
        }
        if (toGo - age < 0) {
            return null; // it has probably gone past by now
        }
        return new Arrival(stop.sequence(), planned, Confidence.ESTIMATED, ifItKeptMoving, ifItKeptMoving);
    }

    private Arrival fromTimetable(StopPoint stop, List<LocalTime> tripStarts, LocalDateTime now,
                                  LocalDateTime afterTrip, Integer reportedDelay) {
        LocalDateTime bestPlanned = null;
        LocalDateTime bestExpected = null;
        boolean bestIsDelayed = false;
        LocalDate today = now.toLocalDate();
        // Yesterday matters just after midnight, tomorrow after the last bus
        for (int day = -1; day <= 1; day++) {
            for (LocalTime start : tripStarts) {
                LocalDateTime departure = today.plusDays(day).atTime(start);
                if (afterTrip != null && !departure.isAfter(afterTrip)) {
                    continue; // that is the bus we are already following, or an earlier one
                }
                LocalDateTime planned = departure.plusMinutes(stop.minutesFromStart());
                boolean delayed = reportedDelay != null
                        && Math.abs(Duration.between(now, planned).toMinutes()) <= DELAY_APPLIES_WITHIN_MINUTES;
                LocalDateTime expected = delayed ? planned.plusMinutes(reportedDelay) : planned;
                if (expected.isBefore(now)) {
                    continue;
                }
                if (bestExpected == null || expected.isBefore(bestExpected)) {
                    bestPlanned = planned;
                    bestExpected = expected;
                    bestIsDelayed = delayed;
                }
            }
        }
        if (bestExpected == null) {
            return new Arrival(stop.sequence(), null, Confidence.SCHEDULED, null, null);
        }
        int minutes = wholeMinutes(minutesBetween(now, bestExpected));
        return new Arrival(stop.sequence(), bestPlanned,
                bestIsDelayed ? Confidence.ESTIMATED : Confidence.SCHEDULED, minutes, minutes);
    }

    static double minutesBetween(LocalDateTime from, LocalDateTime to) {
        return Duration.between(from, to).toMillis() / 60_000.0;
    }

    // Rounds up, never below zero. The small allowance absorbs rounding of metres, so 4.02 shows as 4, not 5.
    private static int wholeMinutes(double minutes) {
        return (int) Math.max(0, Math.ceil(minutes - 0.1));
    }
}
