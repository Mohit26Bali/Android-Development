package com.transittrack.service;

import java.util.ArrayList;
import java.util.Arrays;
import java.util.List;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.transittrack.entity.RouteStop;
import com.transittrack.entity.Trip;
import com.transittrack.live.PathPoint;
import com.transittrack.live.RoutePath;
import com.transittrack.live.RouteProgress;
import com.transittrack.live.StopPoint;
import com.transittrack.repository.RouteStopRepository;
import com.transittrack.repository.TripRepository;

@Service
@Transactional(readOnly = true)
public class TimetableService {

    private final RouteStopRepository routeStops;
    private final TripRepository trips;

    public TimetableService(RouteStopRepository routeStops, TripRepository trips) {
        this.routeStops = routeStops;
        this.trips = trips;
    }

    public Timetable of(Long routeId) {
        List<RouteStop> stops = routeStops.findOrdered(routeId);
        RouteProgress progress = new RouteProgress(stops.stream()
                .map(rs -> new StopPoint(rs.getStop().getId(), rs.getSequenceNumber(),
                        rs.getMinutesFromStart(), rs.getMetresFromStart()))
                .toList());
        return new Timetable(stops, progress,
                trips.findByRouteIdOrderByStartTime(routeId).stream().map(Trip::getStartTime).toList(), pathOf(stops));
    }

    /** Joins the roads between the stops. Metres are spread so that every stop is exactly at its own distance. */
    private static RoutePath pathOf(List<RouteStop> stops) {
        List<PathPoint> points = new ArrayList<>();
        for (int i = 1; i < stops.size(); i++) {
            RouteStop to = stops.get(i);
            if (to.getPathToHere() == null) {
                return null;
            }
            double[][] road = Arrays.stream(to.getPathToHere().split(";"))
                    .map(p -> Arrays.stream(p.split(",")).mapToDouble(Double::parseDouble).toArray())
                    .toArray(double[][]::new);
            double[] done = new double[road.length];
            for (int k = 1; k < road.length; k++) {
                double shrink = Math.cos(Math.toRadians(road[k][0]));
                done[k] = done[k - 1] + Math.hypot(road[k][0] - road[k - 1][0], (road[k][1] - road[k - 1][1]) * shrink);
            }
            int start = stops.get(i - 1).getMetresFromStart();
            double length = to.getMetresFromStart() - start;
            for (int k = i == 1 ? 0 : 1; k < road.length; k++) {
                points.add(new PathPoint(road[k][0], road[k][1],
                        start + (done[road.length - 1] == 0 ? length : length * done[k] / done[road.length - 1])));
            }
        }
        return points.size() < 2 ? null : new RoutePath(points);
    }
}
