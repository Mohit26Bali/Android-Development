package com.transittrack.dto.response;

import java.util.List;

/** The whole network for the map. It never changes during a day, so the app keeps it for offline use. */
public record MapResponse(List<MapRoute> routes, List<MapStop> stops) {

    /** path: [latitude, longitude, metres from the first stop] for each point of the road. */
    public record MapRoute(Long id, String routeNumber, String color, String destination, List<double[]> path) {
    }

    public record MapStop(Long id, String name, String area, double latitude, double longitude, List<Long> routeIds) {
    }
}
