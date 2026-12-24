package com.greencollect.service;

import java.time.Clock;
import java.time.Duration;
import java.time.Instant;
import java.util.Map;
import java.util.Optional;
import java.util.concurrent.ConcurrentHashMap;

import org.springframework.stereotype.Component;

import com.greencollect.entity.Place;

/**
 * Where collectors are during their round. Only the newest position is kept, only in memory, and never in the database:
 * nobody can look up later where a collector has been.
 */
@Component
public class LiveRounds {

    /** Older than this, the position is shown as "last seen". */
    static final Duration FRESH = Duration.ofSeconds(60);
    /** Older than this, the round counts as over, for example because the app was closed. */
    static final Duration FORGET = Duration.ofMinutes(10);

    public record Position(String roundKey, Place place, Instant at) {
    }

    private final Map<Long, Position> positions = new ConcurrentHashMap<>();
    private final Map<Long, String> endedKeys = new ConcurrentHashMap<>();
    private final Clock clock;

    public LiveRounds(Clock clock) {
        this.clock = clock;
    }

    /** The first position starts the round. False if this round was already ended: a late message must not bring it back. */
    public boolean report(Long collectorId, String roundKey, Place place) {
        // compute() locks this collector, so report and end cannot run through each other
        return positions.compute(collectorId, (id, old) ->
                roundKey.equals(endedKeys.get(id)) ? old : new Position(roundKey, place, clock.instant())) != null
                && !roundKey.equals(endedKeys.get(collectorId));
    }

    public void end(Long collectorId, String roundKey) {
        positions.compute(collectorId, (id, old) -> {
            endedKeys.put(id, roundKey);
            return old == null || old.roundKey().equals(roundKey) ? null : old;
        });
    }

    public Optional<Position> of(Long collectorId) {
        return Optional.ofNullable(positions.computeIfPresent(collectorId,
                (id, p) -> age(p).compareTo(FORGET) > 0 ? null : p));
    }

    public Duration age(Position p) {
        return Duration.between(p.at(), clock.instant());
    }
}
