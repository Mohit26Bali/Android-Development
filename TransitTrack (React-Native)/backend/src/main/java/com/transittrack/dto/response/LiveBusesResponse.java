package com.transittrack.dto.response;

import java.util.List;

import com.transittrack.live.VehicleView;

/** The buses of one route that can be seen now. */
public record LiveBusesResponse(Long routeId, List<VehicleView> vehicles) {
}
