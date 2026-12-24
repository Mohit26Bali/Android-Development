package com.transittrack.dto.response;

/** One route's next bus at a stop. */
public record StopArrivalResponse(Long routeId, String routeNumber, String color, String destination,
                                  ArrivalResponse arrival, int currentAlerts, boolean simulated) {
}
