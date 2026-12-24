package com.transittrack.live;

import static org.assertj.core.api.Assertions.assertThat;

import java.time.LocalDateTime;
import java.time.LocalTime;
import java.util.List;

import org.junit.jupiter.api.Test;

class ArrivalEstimatorTest {

    // A(0 min) -- B(5) -- C(10) -- D(20), departures 08:00, 08:30 and 23:50
    private final RouteProgress route = new RouteProgress(List.of(new StopPoint(1, 1, 0, 0),
            new StopPoint(2, 2, 5, 1000), new StopPoint(3, 3, 10, 3000), new StopPoint(4, 4, 20, 5000)));
    private final List<LocalTime> starts = List.of(LocalTime.of(8, 0), LocalTime.of(8, 30), LocalTime.of(23, 50));
    private final ArrivalEstimator estimator = new ArrivalEstimator();

    private static LocalDateTime at(int hour, int minute) {
        return LocalDateTime.of(2026, 1, 5, hour, minute);
    }

    private Arrival arrival(int sequence, LocalDateTime now, Sighting sighting, Integer delay) {
        return estimator.estimate(route, starts, now, sighting == null ? List.of() : List.of(sighting), delay).get(sequence - 1);
    }

    private void check(Arrival a, Confidence confidence, Integer min, Integer max) {
        assertThat(a.confidence()).isEqualTo(confidence);
        assertThat(a.minMinutes()).isEqualTo(min);
        assertThat(a.maxMinutes()).isEqualTo(max);
    }

    @Test
    void timetableOnly() {
        Arrival c = arrival(3, at(8, 2), null, null);
        check(c, Confidence.SCHEDULED, 8, 8);
        assertThat(c.planned()).isEqualTo(at(8, 10));
        check(arrival(1, at(8, 2), null, null), Confidence.SCHEDULED, 28, 28); // 08:00 has left A
    }

    @Test
    void liveBusGivesOneNumber() {
        // At B at 08:08, so 3 minutes late
        Sighting atB = new Sighting(at(8, 0), 1000, at(8, 8));
        check(arrival(3, at(8, 8), atB, null), Confidence.LIVE, 5, 5);
        check(arrival(4, at(8, 8), atB, null), Confidence.LIVE, 15, 15);
        // Already passed A: the next one there is the 08:30, from the timetable
        Arrival a = arrival(1, at(8, 8), atB, null);
        check(a, Confidence.SCHEDULED, 22, 22);
        assertThat(a.planned()).isEqualTo(at(8, 30));
    }

    @Test
    void ageingBusGivesARangeThatWidens() {
        Sighting atB = new Sighting(at(8, 0), 1000, at(8, 8));
        check(arrival(4, at(8, 10), atB, null), Confidence.AGEING, 13, 15);
        check(arrival(4, at(8, 13), atB, null), Confidence.AGEING, 10, 15);
        check(arrival(3, at(8, 13), atB, null), Confidence.AGEING, 0, 5);
    }

    @Test
    void lostBusBecomesAnEstimateThenIsDropped() {
        Sighting atB = new Sighting(at(8, 0), 1000, at(8, 8));
        check(arrival(4, at(8, 15), atB, null), Confidence.ESTIMATED, 8, 8);
        // It must have passed C by now, so C shows the next trip
        check(arrival(3, at(8, 15), atB, null), Confidence.SCHEDULED, 25, 25);
        check(arrival(4, at(8, 39), atB, null), Confidence.SCHEDULED, 11, 11);
    }

    @Test
    void reportedDelayShiftsOnlySoonDepartures() {
        // 08:10 at C is overdue at 08:15, but with a 10 minute delay it is still coming
        Arrival c = arrival(3, at(8, 15), null, 10);
        check(c, Confidence.ESTIMATED, 5, 5);
        assertThat(c.planned()).isEqualTo(at(8, 10));
        check(arrival(1, at(12, 0), null, 10), Confidence.SCHEDULED, 710, 710);
    }

    @Test
    void twoBusesOnOneRoute() {
        Sighting front = new Sighting(at(8, 0), 3000, at(8, 32)); // at C, very late
        Sighting back = new Sighting(at(8, 30), 0, at(8, 32));    // at A
        List<Arrival> all = estimator.estimate(route, starts, at(8, 32), List.of(front, back), null);
        check(all.get(3), Confidence.LIVE, 10, 10); // D gets the front bus
        check(all.get(1), Confidence.LIVE, 5, 5);   // B gets the back bus
    }

    @Test
    void tripsAcrossMidnight() {
        LocalDateTime afterMidnight = LocalDateTime.of(2026, 1, 6, 0, 5);
        check(arrival(4, afterMidnight, null, null), Confidence.SCHEDULED, 5, 5); // yesterday's 23:50
        check(arrival(1, afterMidnight, null, null), Confidence.SCHEDULED, 475, 475); // 08:00
    }

    @Test
    void routeWithoutTrips() {
        check(estimator.estimate(route, List.of(), at(8, 0), List.of(), 5).get(0), Confidence.SCHEDULED, null, null);
    }

    @Test
    void markerStretchesWithAgeAndDisappears() {
        Sighting atB = new Sighting(at(8, 0), 1000, at(8, 8));
        VehicleView live = VehicleView.from(atB, route, at(8, 8));
        assertThat(live).isEqualTo(new VehicleView(1000, 1000, Confidence.LIVE, 0, 3, false));
        VehicleView ageing = VehicleView.from(atB, route, at(8, 12));
        assertThat(ageing).isEqualTo(new VehicleView(1000, 2600, Confidence.AGEING, 240, 3, false));
        assertThat(VehicleView.from(atB, route, at(8, 16)).confidence()).isEqualTo(Confidence.ESTIMATED);
        assertThat(VehicleView.from(atB, route, at(8, 24))).isNull(); // must have finished its trip
    }

    @Test
    void metresAndMinutesConvertBothWays() {
        for (int m = 0; m <= 20; m++) {
            assertThat(route.minutesAt(route.metresAt(m))).isCloseTo(m, org.assertj.core.data.Offset.offset(0.01));
        }
        assertThat(route.metresAt(-3)).isZero();
        assertThat(route.metresAt(99)).isEqualTo(5000);
    }
}
