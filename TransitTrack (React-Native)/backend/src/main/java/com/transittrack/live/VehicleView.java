package com.transittrack.live;

import java.time.LocalDateTime;

/**
 * The bus marker for the route line. The bus is somewhere between metres (last seen) and reachMetres
 * (as far as it could be by now). The app draws the marker across that whole stretch.
 */
public record VehicleView(int metres, int reachMetres, Confidence confidence, int secondsSinceSeen, int lateMinutes,
                          boolean simulated) {

    /** Null when there is no bus to draw: finished its trip, or not seen for too long. */
    public static VehicleView from(Sighting sighting, RouteProgress route, LocalDateTime now) {
        double age = Math.max(0, ArrivalEstimator.minutesBetween(sighting.seenAt(), now));
        double progress = route.minutesAt(sighting.metres());
        boolean finished = sighting.metres() >= route.totalMetres()
                || (age > ArrivalEstimator.AGEING_MINUTES && progress + age > route.totalMinutes());
        if (finished || age > ArrivalEstimator.FORGET_MINUTES) {
            return null;
        }
        Confidence confidence = age < ArrivalEstimator.LIVE_MINUTES ? Confidence.LIVE
                : age <= ArrivalEstimator.AGEING_MINUTES ? Confidence.AGEING : Confidence.ESTIMATED;
        double late = ArrivalEstimator.minutesBetween(sighting.plannedStart(), sighting.seenAt()) - progress;
        return new VehicleView(sighting.metres(), route.metresAt(progress + age), confidence,
                (int) Math.round(age * 60), (int) Math.round(late), sighting.simulated());
    }
}
