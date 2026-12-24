package com.transittrack.live;

import static org.assertj.core.api.Assertions.assertThat;

import java.time.Clock;
import java.time.Duration;
import java.time.Instant;
import java.time.LocalTime;
import java.time.ZoneId;
import java.time.ZoneOffset;
import java.util.List;

import org.junit.jupiter.api.Test;

class BusSimulatorTest {

    /** A clock the test moves by hand. */
    private static class TestClock extends Clock {
        private Instant now = Instant.parse("2026-01-05T08:20:00Z");

        void advance(int seconds) { now = now.plus(Duration.ofSeconds(seconds)); }
        @Override public Instant instant() { return now; }
        @Override public ZoneId getZone() { return ZoneOffset.UTC; }
        @Override public Clock withZone(ZoneId zone) { return this; }
    }

    private final TestClock clock = new TestClock();
    private final BusSimulator simulator = new BusSimulator(clock);
    private final RouteProgress route = new RouteProgress(List.of(
            new StopPoint(1, 1, 0, 0), new StopPoint(2, 2, 10, 2000), new StopPoint(3, 3, 20, 4000)));
    private final List<LocalTime> starts = List.of(LocalTime.of(8, 0), LocalTime.of(8, 30));

    private BusSimulator.State state() {
        return simulator.state(1, route).orElseThrow();
    }

    @Test
    void runsOnItsOwnFasterClock() {
        simulator.start(1, starts, 20, 10, 3);
        assertThat(state().routeTime().toLocalTime()).isEqualTo(LocalTime.of(8, 3)); // the 08:00, 3 late
        assertThat(state().sighting().metres()).isZero();
        clock.advance(30); // 5 route minutes
        assertThat(state().routeTime().toLocalTime()).isEqualTo(LocalTime.of(8, 8));
        assertThat(state().sighting().metres()).isEqualTo(1000);
        assertThat(simulator.state(2, route)).isEmpty();
    }

    @Test
    void losingTheSignalFreezesTheSightingButNotTheBus() {
        simulator.start(1, starts, 20, 10, 0);
        clock.advance(30);
        assertThat(simulator.loseSignal(1)).isTrue();
        clock.advance(12); // 2 route minutes
        VehicleView hidden = VehicleView.from(state().sighting(), route, state().routeTime());
        assertThat(hidden).isEqualTo(new VehicleView(1000, 1400, Confidence.AGEING, 120, 0, true));
        simulator.loseSignal(1); // pressing it twice must not refresh the sighting
        assertThat(state().sighting().metres()).isEqualTo(1000);
        simulator.restoreSignal(1);
        assertThat(state().sighting().metres()).isEqualTo(1400);
    }

    @Test
    void finishesByItself() {
        simulator.start(1, starts, 20, 60, 0);
        clock.advance(26);
        assertThat(simulator.state(1, route)).isEmpty();
        assertThat(simulator.loseSignal(1)).isFalse();
    }

    @Test
    void worksBeforeTheFirstTripOfTheDay() {
        clock.advance(-6 * 3600);
        simulator.start(1, starts, 20, 1, 0);
        assertThat(state().routeTime().toLocalTime()).isEqualTo(LocalTime.of(8, 0));
    }
}
