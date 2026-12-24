package com.transittrack.config.seed;

import java.time.LocalTime;
import java.util.HashMap;
import java.util.Map;

import org.springframework.stereotype.Component;

import com.transittrack.entity.BusRoute;
import com.transittrack.entity.BusStop;
import com.transittrack.entity.RouteStop;
import com.transittrack.entity.Trip;
import com.transittrack.repository.BusRouteRepository;
import com.transittrack.repository.BusStopRepository;
import com.transittrack.repository.RouteStopRepository;
import com.transittrack.repository.TripRepository;

/** A sample network in Mumbai: real places and roads, invented routes and times. 18 stops, 5 running routes and 1 switched off. */
@Component
public class RouteSeed {

    private final BusRouteRepository routes;
    private final BusStopRepository stops;
    private final RouteStopRepository routeStops;
    private final TripRepository trips;
    private static final Map<String, String> COLORS = Map.of("S1", "#0A6F7D", "S2", "#A8286F", "S3", "#6A3FB5",
            "S4", "#8A4B14", "N1", "#2B4170", "X1", "#4B5A53");

    private final NetworkFile network = new NetworkFile();
    private final Map<String, BusStop> byName = new HashMap<>();

    public RouteSeed(BusRouteRepository routes, BusStopRepository stops, RouteStopRepository routeStops,
                     TripRepository trips) {
        this.routes = routes;
        this.stops = stops;
        this.routeStops = routeStops;
        this.trips = trips;
    }

    void run() {
        stop("CSMT", "South Mumbai");
        stop("Crawford Market", "South Mumbai");
        stop("Gateway of India", "Colaba");
        stop("Haji Ali", "Mahalaxmi");
        stop("Worli Naka", "Worli");
        stop("Siddhivinayak Temple", "Prabhadevi");
        stop("Shivaji Park", "Dadar West");
        stop("Dadar TT", "Dadar East");
        stop("Mahim", "Mahim");
        stop("Sion Circle", "Sion");
        stop("Bandra Station", "Bandra West");
        stop("Bandra Kurla Complex", "Bandra East");
        stop("Kurla Station", "Kurla West");
        stop("Ghatkopar Station", "Ghatkopar West");
        stop("IIT Bombay", "Powai");
        stop("Santacruz Station", "Santacruz West");
        stop("Juhu Beach", "Juhu");
        stop("Andheri Station", "Andheri West");

        route("S1", "Every 15 min", true, "07:00", "21:45", 15,
                "CSMT", "Crawford Market", "Haji Ali",
                "Worli Naka", "Siddhivinayak Temple", "Shivaji Park",
                "Dadar TT");
        route("S2", "Every 15 min", true, "07:10", "21:55", 15,
                "Dadar TT", "Shivaji Park", "Siddhivinayak Temple",
                "Worli Naka", "Haji Ali", "Crawford Market",
                "CSMT");
        route("S3", "Every 20 min", true, "07:30", "20:10", 20,
                "Dadar TT", "Sion Circle", "Bandra Kurla Complex",
                "Kurla Station", "Ghatkopar Station", "IIT Bombay");
        route("S4", "Every 30 min", true, "08:00", "19:30", 30,
                "Andheri Station", "Juhu Beach", "Santacruz Station",
                "Bandra Station", "Bandra Kurla Complex");
        route("N1", "Night, every 40 min", true, "20:00", "23:20", 40,
                "Dadar TT", "Mahim", "Bandra Station",
                "Santacruz Station", "Andheri Station");
        route("X1", "Festival days only", false, "08:30", "09:30", 30,
                "Gateway of India", "CSMT", "Haji Ali");
    }

    private void stop(String name, String area) {
        BusStop stop = new BusStop(name, area);
        NetworkFile.Place place = network.place(name);
        stop.setPlace(place.latitude(), place.longitude());
        byName.put(name, stops.save(stop));
    }

    private void route(String number, String label, boolean active, String first, String last, int everyMinutes,
                       String... names) {
        BusRoute route = routes.save(new BusRoute(number, names[0], names[names.length - 1], label,
                COLORS.get(number), active));
        int minutes = 0;
        int metres = 0;
        for (int i = 0; i < names.length; i++) {
            NetworkFile.Road road = i == 0 ? null : network.road(names[i - 1], names[i]);
            minutes += road == null ? 0 : road.minutes();
            metres += road == null ? 0 : road.metres();
            RouteStop rs = new RouteStop(route, byName.get(names[i]), i + 1, minutes, metres);
            rs.setPathToHere(road == null ? null : road.path());
            routeStops.save(rs);
        }
        int end = LocalTime.parse(last).toSecondOfDay();
        for (int t = LocalTime.parse(first).toSecondOfDay(); t <= end; t += everyMinutes * 60) {
            trips.save(new Trip(route, LocalTime.ofSecondOfDay(t)));
        }
    }
}
