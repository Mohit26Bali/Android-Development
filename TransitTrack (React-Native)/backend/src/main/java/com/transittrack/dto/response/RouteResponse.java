package com.transittrack.dto.response;

import java.util.List;

import com.transittrack.entity.BusRoute;

/** departures ("07:00", ...) is only filled in for a single route. The app keeps it to show the timetable offline. */

public record RouteResponse(Long id, String routeNumber, String origin, String destination, String displayName,
                            String serviceLabel, String color, boolean active, int stopCount, int currentAlerts,
                            List<String> departures) {

    public static RouteResponse from(BusRoute r, int stopCount, int currentAlerts, List<String> departures) {
        return new RouteResponse(r.getId(), r.getRouteNumber(), r.getOrigin(), r.getDestination(),
                r.getDisplayName(), r.getServiceLabel(), r.getColor(), r.isActive(), stopCount, currentAlerts, departures);
    }
}
