package com.transittrack.service;

import java.time.Clock;
import java.time.LocalDateTime;
import java.time.LocalTime;
import java.util.ArrayList;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.stream.Collectors;

import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import com.transittrack.dto.response.ArrivalResponse;
import com.transittrack.dto.response.ReportResponse;
import com.transittrack.dto.response.RouteResponse;
import com.transittrack.dto.response.RouteStopResponse;
import com.transittrack.entity.BusRoute;
import com.transittrack.entity.RouteStop;
import com.transittrack.live.Arrival;
import com.transittrack.live.ArrivalEstimator;
import com.transittrack.repository.BusRouteRepository;
import com.transittrack.repository.RouteStopRepository;

@Service
@Transactional(readOnly = true)
public class RouteService {

    private final BusRouteRepository routes;
    private final RouteStopRepository routeStops;
    private final TimetableService timetables;
    private final ReportService reports;
    private final Clock clock;

    public RouteService(BusRouteRepository routes, RouteStopRepository routeStops, TimetableService timetables,
                        ReportService reports, Clock clock) {
        this.routes = routes;
        this.routeStops = routeStops;
        this.timetables = timetables;
        this.reports = reports;
        this.clock = clock;
    }

    /** Active routes. The search also matches stop names, so "dadar" finds every route that goes there. */
    public List<RouteResponse> list(String query) {
        List<BusRoute> found = query == null || query.isBlank()
                ? routes.findByActiveTrueOrderByRouteNumber()
                : routes.searchActive("%" + escape(query.trim().toLowerCase(Locale.ROOT)) + "%");
        Map<Long, Long> stopCounts = routeStops.findAllOnActiveRoutes().stream()
                .collect(Collectors.groupingBy(rs -> rs.getRoute().getId(), Collectors.counting()));
        Map<Long, Long> alertCounts = reports.current(null).stream()
                .collect(Collectors.groupingBy(ReportResponse::routeId, Collectors.counting()));
        return found.stream()
                .map(r -> RouteResponse.from(r, stopCounts.getOrDefault(r.getId(), 0L).intValue(),
                        alertCounts.getOrDefault(r.getId(), 0L).intValue(), List.of()))
                .toList();
    }

    public RouteResponse get(Long id) {
        BusRoute route = require(id);
        Timetable timetable = timetables.of(id);
        return RouteResponse.from(route, timetable.stops().size(), reports.current(id).size(),
                timetable.tripStarts().stream().map(LocalTime::toString).toList());
    }

    /** Stops in route order, each with its next planned time from the timetable. */
    public List<RouteStopResponse> stops(Long id) {
        require(id);
        Timetable timetable = timetables.of(id);
        List<Arrival> planned = new ArrivalEstimator().estimate(timetable.progress(), timetable.tripStarts(),
                LocalDateTime.now(clock), List.of(), null);
        List<RouteStopResponse> result = new ArrayList<>();
        for (int i = 0; i < planned.size(); i++) {
            RouteStop rs = timetable.stops().get(i);
            LocalDateTime time = planned.get(i).planned();
            result.add(new RouteStopResponse(rs.getStop().getId(), rs.getStop().getName(), rs.getStop().getArea(),
                    rs.getSequenceNumber(), rs.getMinutesFromStart(), rs.getMetresFromStart(),
                    time == null ? null : time.format(ArrivalResponse.HH_MM)));
        }
        return result;
    }

    List<Long> activeIds() {
        return routes.findByActiveTrueOrderByRouteNumber().stream().map(BusRoute::getId).toList();
    }

    BusRoute require(Long id) {
        return routes.findById(id)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Route not found"));
    }

    // % and _ are wildcards in SQL; a user typing them means the plain characters
    private static String escape(String text) {
        return text.replace("!", "!!").replace("%", "!%").replace("_", "!_");
    }
}
