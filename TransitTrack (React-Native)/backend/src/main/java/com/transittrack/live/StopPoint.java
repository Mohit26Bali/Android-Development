package com.transittrack.live;

/** A stop's position along its route, in timetable minutes and in metres. */
public record StopPoint(long stopId, int sequence, int minutesFromStart, int metresFromStart) {
}
