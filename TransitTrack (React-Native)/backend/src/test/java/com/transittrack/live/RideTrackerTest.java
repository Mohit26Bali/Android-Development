package com.transittrack.live;

import static org.assertj.core.api.Assertions.assertThat;

import java.time.LocalDateTime;
import java.time.LocalTime;
import java.util.List;

import org.junit.jupiter.api.Test;

import com.transittrack.live.RideTracker.Verdict;

class RideTrackerTest {

    // A straight road to the north: 0.01 degrees is 1112 metres
    private final RouteProgress route = new RouteProgress(List.of(new StopPoint(1, 1, 0, 0),
            new StopPoint(2, 2, 3, 1112), new StopPoint(3, 3, 6, 2224)));
    private final RoutePath path = new RoutePath(List.of(new PathPoint(0, 0, 0), new PathPoint(0.02, 0, 2224)));
    private final LocalDateTime start = LocalDateTime.of(2026, 1, 5, 8, 0);
    private final RideTracker tracker = new RideTracker(route, path, start, 1);

    private Verdict at(double latitude, double longitude, double accuracy, int second) {
        return tracker.accept(latitude, longitude, accuracy, start.plusSeconds(second));
    }

    @Test
    void refusesWhatCannotBeThisBus() {
        assertThat(at(0.002, 0, 500, 0)).isEqualTo(Verdict.TOO_VAGUE);
        assertThat(at(0.002, 0.002, 10, 0)).isEqualTo(Verdict.OFF_ROUTE); // 222 m beside the road
        assertThat(tracker.metres()).isNull();
        assertThat(at(0.002, 0.0003, 10, 0)).isEqualTo(Verdict.ON_ROUTE);
        assertThat(tracker.metres()).isCloseTo(222, org.assertj.core.data.Offset.offset(2.0));
        assertThat(at(0.015, 0, 10, 10)).isEqualTo(Verdict.TOO_FAST);
        assertThat(at(0.000, 0, 10, 20)).isEqualTo(Verdict.WRONG_WAY);
        assertThat(at(0.0015, 0, 10, 30)).isEqualTo(Verdict.ON_ROUTE); // a little wobble is normal
        assertThat(tracker.metres()).isCloseTo(222, org.assertj.core.data.Offset.offset(2.0));
    }

    @Test
    void standingStillIsNeverABus() {
        at(0.002, 0, 10, 0);
        at(0.002, 0, 10, 600);
        assertThat(tracker.isVisible()).isFalse();
        assertThat(tracker.sighting(false)).isNull();
        assertThat(tracker.visibleAfter().stopId()).isEqualTo(2);
        at(0.0101, 0, 10, 700);
        assertThat(tracker.isVisible()).isTrue();
    }

    @Test
    void sameRoadTwicePicksTheLikelyPass() {
        // There and back on one road
        RoutePath loop = new RoutePath(List.of(new PathPoint(0, 0, 0), new PathPoint(0.02, 0, 2224), new PathPoint(0, 0, 4448)));
        assertThat(loop.match(0.005, 0, 500, 0).metres()).isCloseTo(556, org.assertj.core.data.Offset.offset(2.0));
        assertThat(loop.match(0.005, 0, 3500, 3400).metres()).isCloseTo(3892, org.assertj.core.data.Offset.offset(2.0));
    }

    @Test
    void findsTheRightDeparture() {
        List<LocalTime> starts = List.of(LocalTime.of(8, 0), LocalTime.of(8, 15));
        assertThat(TripFinder.plannedStart(starts, start.plusMinutes(16), 6)).isEqualTo(start); // 10 late, not 5 early
        assertThat(TripFinder.plannedStart(starts, start.plusMinutes(22), 6)).isEqualTo(start.plusMinutes(15));
        assertThat(TripFinder.plannedStart(starts, start.plusHours(4), 6)).isEqualTo(start.plusHours(4).minusMinutes(6));
    }
}
