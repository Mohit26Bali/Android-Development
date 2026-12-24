package com.transittrack.live;

import java.time.LocalDateTime;

/** Where a bus was, and when. plannedStart says which trip it is running. simulated = made up for the demo. */
public record Sighting(LocalDateTime plannedStart, int metres, LocalDateTime seenAt, boolean simulated) {

    public Sighting(LocalDateTime plannedStart, int metres, LocalDateTime seenAt) {
        this(plannedStart, metres, seenAt, false);
    }
}
