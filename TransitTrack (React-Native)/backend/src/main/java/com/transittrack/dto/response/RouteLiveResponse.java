package com.transittrack.dto.response;

import java.util.List;

import com.transittrack.live.VehicleView;

/**
 * Everything the route line needs in one call.
 * crowd is null when no rider said anything in the last 15 minutes.
 * routeTime is the clock these numbers were worked out on. For a simulated bus it runs faster than real
 * time, and simulation is not null. The app must show a "Simulated" label whenever simulated is true.
 */
public record RouteLiveResponse(Long routeId, String routeTime, int totalMetres, List<VehicleView> vehicles,
                                List<ArrivalResponse> arrivals, List<ReportResponse> alerts,
                                CrowdResponse crowd,
                                boolean simulated, Simulation simulation) {

    public record Simulation(int speed, boolean signalLost) {
    }
}
