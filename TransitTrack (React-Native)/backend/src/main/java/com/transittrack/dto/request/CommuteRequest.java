package com.transittrack.dto.request;

import jakarta.validation.constraints.NotNull;

public record CommuteRequest(
        @NotNull(message = "Choose a route") Long routeId,
        @NotNull(message = "Choose a stop") Long stopId) {
}
