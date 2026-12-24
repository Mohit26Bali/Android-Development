package com.transittrack.service;

import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.web.server.ResponseStatusException;

import com.transittrack.dto.request.StartBusRequest;
import com.transittrack.dto.response.RouteLiveResponse;
import com.transittrack.live.BusSimulator;

/** Controls the pretend buses. Every action answers with the route's new live state. */
@Service
public class DemoService {

    private static final int DEFAULT_SPEED = 10;
    private static final int DEFAULT_LATE = 3;

    private final BusSimulator simulator;
    private final RouteService routes;
    private final TimetableService timetables;
    private final LiveService live;

    public DemoService(BusSimulator simulator, RouteService routes, TimetableService timetables, LiveService live) {
        this.simulator = simulator;
        this.routes = routes;
        this.timetables = timetables;
        this.live = live;
    }

    public RouteLiveResponse start(Long routeId, StartBusRequest request) {
        routes.require(routeId);
        Timetable timetable = timetables.of(routeId);
        if (timetable.tripStarts().isEmpty()) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "This route has no departures to simulate");
        }
        int speed = request == null || request.speed() == null ? DEFAULT_SPEED : request.speed();
        int late = request == null || request.lateMinutes() == null ? DEFAULT_LATE : request.lateMinutes();
        simulator.start(routeId, timetable.tripStarts(), timetable.progress().totalMinutes(), speed, late);
        return live.forRoute(routeId);
    }

    public RouteLiveResponse signal(Long routeId, boolean on) {
        routes.require(routeId);
        boolean running = on ? simulator.restoreSignal(routeId) : simulator.loseSignal(routeId);
        if (!running) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "No simulated bus is running on this route");
        }
        return live.forRoute(routeId);
    }

    public RouteLiveResponse stop(Long routeId) {
        routes.require(routeId);
        simulator.stop(routeId);
        return live.forRoute(routeId);
    }
}
