package com.greencollect.service;

import static org.assertj.core.api.Assertions.assertThat;

import java.time.Clock;
import java.time.Duration;
import java.time.Instant;
import java.time.ZoneId;
import java.time.ZoneOffset;

import org.junit.jupiter.api.Test;

import com.greencollect.entity.Place;

/** A position gets old, and is forgotten after ten minutes. */
class LiveRoundsTest {

    private Instant now = Instant.parse("2026-12-24T06:00:00Z");
    private final LiveRounds rounds = new LiveRounds(new Clock() {
        @Override public ZoneId getZone() { return ZoneOffset.UTC; }
        @Override public Clock withZone(ZoneId zone) { return this; }
        @Override public Instant instant() { return now; }
    });

    @Test
    void aSilentPhoneIsForgotten() {
        rounds.report(1L, "round-one", new Place(19, 72));
        now = now.plus(Duration.ofMinutes(9));
        assertThat(rounds.of(1L)).hasValueSatisfying(p -> assertThat(rounds.age(p)).isEqualTo(Duration.ofMinutes(9)));
        now = now.plus(Duration.ofMinutes(2));
        assertThat(rounds.of(1L)).isEmpty();
        assertThat(rounds.report(1L, "round-one", new Place(19, 72))).isTrue(); // the phone is back: same round goes on
    }

    @Test
    void endingAnOldRoundDoesNotStopANewOne() {
        rounds.report(1L, "round-two", new Place(19, 72));
        rounds.end(1L, "round-one");
        assertThat(rounds.of(1L)).isPresent();
    }
}
