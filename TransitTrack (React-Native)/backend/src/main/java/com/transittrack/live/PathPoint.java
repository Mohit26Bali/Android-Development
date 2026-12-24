package com.transittrack.live;

/** A point of the road a route follows, and how many metres from the first stop it is. */
public record PathPoint(double latitude, double longitude, double metres) {
}
