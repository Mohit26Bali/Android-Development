package com.transittrack.service;

import java.util.List;
import java.util.Map;
import java.util.stream.Collectors;

import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import com.transittrack.dto.response.StopResponse;
import com.transittrack.dto.response.StopResponse.RouteRef;
import com.transittrack.entity.RouteStop;
import com.transittrack.repository.BusStopRepository;
import com.transittrack.repository.RouteStopRepository;

@Service
@Transactional(readOnly = true)
public class StopService {

    private final BusStopRepository stops;
    private final RouteStopRepository routeStops;

    public StopService(BusStopRepository stops, RouteStopRepository routeStops) {
        this.stops = stops;
        this.routeStops = routeStops;
    }

    /** Every stop with the active routes that serve it. */
    public List<StopResponse> list() {
        Map<Long, List<RouteRef>> byStop = routeStops.findAllOnActiveRoutes().stream()
                .collect(Collectors.groupingBy(rs -> rs.getStop().getId(),
                        Collectors.mapping(rs -> new RouteRef(rs.getRoute().getId(), rs.getRoute().getRouteNumber(),
                                rs.getRoute().getDestination()), Collectors.toList())));
        return stops.findAllByOrderByName().stream()
                .map(s -> new StopResponse(s.getId(), s.getName(), s.getArea(), byStop.getOrDefault(s.getId(), List.of())))
                .toList();
    }

    List<RouteStop> routesServing(Long stopId) {
        if (!stops.existsById(stopId)) {
            throw new ResponseStatusException(HttpStatus.NOT_FOUND, "Stop not found");
        }
        return routeStops.findAllOnActiveRoutes().stream()
                .filter(rs -> rs.getStop().getId().equals(stopId)).toList();
    }
}
