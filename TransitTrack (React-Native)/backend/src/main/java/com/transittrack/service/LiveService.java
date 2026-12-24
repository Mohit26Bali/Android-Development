package com.transittrack.service;

import java.time.Clock;
import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.List;
import java.util.Objects;
import java.util.Optional;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.transittrack.dto.response.ArrivalResponse;
import com.transittrack.dto.response.LiveBusesResponse;
import com.transittrack.dto.response.ReportResponse;
import com.transittrack.dto.response.RouteLiveResponse;
import com.transittrack.dto.response.StopArrivalResponse;
import com.transittrack.entity.BusRoute;
import com.transittrack.entity.IssueType;
import com.transittrack.entity.RouteStop;
import com.transittrack.live.Arrival;
import com.transittrack.live.ArrivalEstimator;
import com.transittrack.live.BusSimulator;
import com.transittrack.live.RouteProgress;
import com.transittrack.live.SharedRides;
import com.transittrack.live.Sighting;
import com.transittrack.live.VehicleView;

/** Puts timetable, bus position and rider reports together into arrival times with a confidence level. */
@Service
@Transactional(readOnly = true)
public class LiveService {

    private final RouteService routes;
    private final StopService stops;
    private final TimetableService timetables;
    private final ReportService reports;
    private final CrowdService crowds;
    private final SharedRides shared;
    private final BusSimulator simulator;
    private final Clock clock;
    private final ArrivalEstimator estimator = new ArrivalEstimator();

    public LiveService(RouteService routes, StopService stops, TimetableService timetables, ReportService reports,
                       CrowdService crowds, SharedRides shared, BusSimulator simulator, Clock clock) {
        this.routes = routes;
        this.stops = stops;
        this.timetables = timetables;
        this.reports = reports;
        this.crowds = crowds;
        this.shared = shared;
        this.simulator = simulator;
        this.clock = clock;
    }

    public RouteLiveResponse forRoute(Long routeId) {
        routes.require(routeId);
        Timetable timetable = timetables.of(routeId);
        List<ReportResponse> alerts = reports.current(routeId);
        Optional<BusSimulator.State> sim = simulator.state(routeId, timetable.progress());
        LocalDateTime now = sim.map(BusSimulator.State::routeTime).orElseGet(() -> LocalDateTime.now(clock));
        List<Sighting> buses = sim.map(s -> List.of(s.sighting()))
                .orElseGet(() -> shared.buses(routeId, timetable.progress(), now));

        List<Arrival> arrivals = estimator.estimate(timetable.progress(), timetable.tripStarts(), now,
                buses, reportedDelay(alerts));
        List<ArrivalResponse> body = new ArrayList<>();
        for (int i = 0; i < arrivals.size(); i++) {
            body.add(ArrivalResponse.from(timetable.stops().get(i).getStop().getId(), arrivals.get(i)));
        }
        return new RouteLiveResponse(routeId, now.format(ArrivalResponse.HH_MM), timetable.progress().totalMetres(),
                views(buses, timetable.progress(), now), body, alerts,
                crowds.now(routeId, alerts), buses.stream().anyMatch(Sighting::simulated),
                sim.map(s -> new RouteLiveResponse.Simulation(s.speed(), s.signalLost())).orElse(null));
    }

    /** Every bus that can be seen now, for the map. */
    public List<LiveBusesResponse> allBuses() {
        return routes.activeIds().stream()
                .filter(id -> simulator.isRunning(id) || shared.routeIds().contains(id))
                .map(id -> new LiveBusesResponse(id, forRoute(id).vehicles()))
                .filter(r -> !r.vehicles().isEmpty()).toList();
    }

    // Front bus first; buses that have finished are left out
    private static List<VehicleView> views(List<Sighting> buses, RouteProgress route, LocalDateTime now) {
        return buses.stream().map(bus -> VehicleView.from(bus, route, now)).filter(Objects::nonNull)
                .sorted(Comparator.comparing(VehicleView::metres).reversed()).toList();
    }

    /** Next bus of every active route that serves this stop, soonest first. */
    public List<StopArrivalResponse> forStop(Long stopId) {
        return stops.routesServing(stopId).stream()
                .map(RouteStop::getRoute)
                .map(route -> forStop(route, stopId))
                .sorted((a, b) -> Integer.compare(soonest(a), soonest(b)))
                .toList();
    }

    private StopArrivalResponse forStop(BusRoute route, Long stopId) {
        RouteLiveResponse live = forRoute(route.getId());
        ArrivalResponse arrival = live.arrivals().stream()
                .filter(a -> a.stopId().equals(stopId)).findFirst().orElseThrow();
        return new StopArrivalResponse(route.getId(), route.getRouteNumber(), route.getColor(), route.getDestination(), arrival,
                live.alerts().size(), live.simulated());
    }

    private static int soonest(StopArrivalResponse a) {
        return a.arrival().minMinutes() == null ? Integer.MAX_VALUE : a.arrival().minMinutes();
    }

    /** The middle value of the delays riders reported, so one wild number does not decide. Null if none. */
    static Integer reportedDelay(List<ReportResponse> alerts) {
        List<Integer> delays = alerts.stream()
                .filter(r -> r.issueType() == IssueType.DELAY)
                .map(ReportResponse::delayMinutes)
                .filter(Objects::nonNull)
                .sorted().toList();
        return delays.isEmpty() ? null : delays.get((delays.size() - 1) / 2);
    }
}
