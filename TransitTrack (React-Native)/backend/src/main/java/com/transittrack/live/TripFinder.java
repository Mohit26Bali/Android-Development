package com.transittrack.live;

import java.time.Duration;
import java.time.LocalDateTime;
import java.time.LocalTime;
import java.util.List;

/** Finds out which departure a bus is running, from where it is at what time. */
public final class TripFinder {

    private static final int MAX_EARLY = 3;
    private static final int MAX_LATE = 45;

    private TripFinder() {
    }

    /**
     * The planned departure that fits best. Buses run late far more often than early.
     * If none fits (an extra bus), the bus counts as being exactly on its own plan.
     */
    public static LocalDateTime plannedStart(List<LocalTime> tripStarts, LocalDateTime seenAt, double minutesDone) {
        LocalDateTime leftAt = seenAt.minusSeconds(Math.round(minutesDone * 60));
        LocalDateTime best = null;
        long bestGap = Long.MAX_VALUE;
        for (int day = -1; day <= 1; day++) {
            for (LocalTime start : tripStarts) {
                LocalDateTime planned = leftAt.toLocalDate().plusDays(day).atTime(start);
                long late = Duration.between(planned, leftAt).toSeconds();
                if (late >= -MAX_EARLY * 60 && late <= MAX_LATE * 60 && Math.abs(late) < bestGap) {
                    best = planned;
                    bestGap = Math.abs(late);
                }
            }
        }
        return best == null ? leftAt : best;
    }
}
