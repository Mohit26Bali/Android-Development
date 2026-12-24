package com.transittrack.service;

import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.transittrack.dto.response.MapResponse;
import com.transittrack.dto.response.MapResponse.MapRoute;
import com.transittrack.dto.response.MapResponse.MapStop;
import com.transittrack.entity.BusRoute;
import com.transittrack.entity.BusStop;
import com.transittrack.entity.RouteStop;
import com.transittrack.repository.BusRouteRepository;

@Service
@Transactional(readOnly = true)
public class MapService {

    private final BusRouteRepository routes;
    private final TimetableService timetables;

    public MapService(BusRouteRepository routes, TimetableService timetables) {
        this.routes = routes;
        this.timetables = timetables;
    }

    /** Active routes that have a road shape, and the stops on them. */
    public MapResponse network() {
        List<MapRoute> lines = new ArrayList<>();
        Map<Long, MapStop> stops = new LinkedHashMap<>();
        for (BusRoute route : routes.findByActiveTrueOrderByRouteNumber()) {
            Timetable timetable = timetables.of(route.getId());
            if (!timetable.hasPath()) {
                continue;
            }
            lines.add(new MapRoute(route.getId(), route.getRouteNumber(), route.getColor(), route.getDestination(),
                    timetable.path().points().stream()
                            .map(p -> new double[] {p.latitude(), p.longitude(), Math.round(p.metres())}).toList()));
            for (RouteStop rs : timetable.stops()) {
                BusStop s = rs.getStop();
                stops.computeIfAbsent(s.getId(), id -> new MapStop(id, s.getName(), s.getArea(),
                        s.getLatitude(), s.getLongitude(), new ArrayList<>())).routeIds().add(route.getId());
            }
        }
        return new MapResponse(lines, List.copyOf(stops.values()));
    }
}
