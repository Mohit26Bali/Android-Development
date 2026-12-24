package com.transittrack.dto.request;

import jakarta.validation.constraints.NotNull;

/** simulated is only for the demo, and refused when the demo is switched off. */
public record StartRideRequest(
        @NotNull(message = "Choose a route") Long routeId,
        @NotNull(message = "Choose where you get off") Long untilStopId,
        boolean simulated) {
}
