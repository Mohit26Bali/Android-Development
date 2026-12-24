package com.transittrack.dto.response;

/** plannedTime is the next planned time at this stop ("08:40"), or null if the route has no trips. */
public record RouteStopResponse(Long stopId, String name, String area, int sequenceNumber,
                                int minutesFromStart, int metresFromStart, String plannedTime) {
}
