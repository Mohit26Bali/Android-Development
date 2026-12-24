package com.transittrack.service;

import java.time.LocalTime;
import java.util.List;

import com.transittrack.entity.RouteStop;
import com.transittrack.live.RoutePath;
import com.transittrack.live.RouteProgress;

/** One route's stops and departures, ready for the estimator. */
public record Timetable(List<RouteStop> stops, RouteProgress progress, List<LocalTime> tripStarts, RoutePath path) {

    /** False for a route without a road shape: it has no place on the map and cannot be shared. */
    public boolean hasPath() {
        return path != null;
    }
}
