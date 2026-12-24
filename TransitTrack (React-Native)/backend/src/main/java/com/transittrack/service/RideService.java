package com.transittrack.service;

import java.time.Clock;
import java.time.Duration;
import java.time.LocalDateTime;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import com.transittrack.dto.request.PositionRequest;
import com.transittrack.dto.request.StartRideRequest;
import com.transittrack.dto.response.RideResponse;
import com.transittrack.entity.BusRoute;
import com.transittrack.entity.BusStop;
import com.transittrack.entity.Ride;
import com.transittrack.entity.RideEnd;
import com.transittrack.entity.RouteStop;
import com.transittrack.exception.InvalidFieldException;
import com.transittrack.live.BusSimulator;
import com.transittrack.live.RideTracker;
import com.transittrack.live.RideTracker.Verdict;
import com.transittrack.live.SharedRides;
import com.transittrack.live.StopPoint;
import com.transittrack.live.TripFinder;
import com.transittrack.repository.RideRepository;

/**
 * "I'm on board". The phone sends where it is, the bus becomes visible to people waiting.
 * Positions are turned into metres along the route and then thrown away.
 */
@Service
public class RideService {

    private static final Duration LEFT_AFTER = Duration.ofMinutes(2);
    private static final Duration LONGEST = Duration.ofHours(3);
    private static final int ARRIVED_WITHIN_METRES = 40;
    private static final int SIMULATED_SPEED_UP = 20;

    private final RideRepository rides;
    private final AccountService accounts;
    private final RouteService routes;
    private final TimetableService timetables;
    private final SharedRides shared;
    private final BusSimulator simulator;
    private final Clock clock;
    private final boolean demo;

    public RideService(RideRepository rides, AccountService accounts, RouteService routes, TimetableService timetables,
                       SharedRides shared, BusSimulator simulator, Clock clock,
                       @Value("${app.demo.enabled}") boolean demo) {
        this.rides = rides;
        this.accounts = accounts;
        this.routes = routes;
        this.timetables = timetables;
        this.shared = shared;
        this.simulator = simulator;
        this.clock = clock;
        this.demo = demo;
    }

    /** Starts sharing. Someone can only be on one bus, so an earlier ride ends. */
    @Transactional
    public RideResponse start(Long userId, StartRideRequest request) {
        if (request.simulated() && !demo) {
            throw new InvalidFieldException("simulated", "The demo is switched off on this server");
        }
        BusRoute route = routes.require(request.routeId());
        Timetable timetable = timetables.of(route.getId());
        if (!route.isActive() || !timetable.hasPath()) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "This route cannot be shared at the moment");
        }
        if (simulator.state(route.getId(), timetable.progress()).isPresent()) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "A simulated bus is running here. Remove it first.");
        }
        BusStop until = timetable.stops().stream().skip(1).map(RouteStop::getStop)
                .filter(s -> s.getId().equals(request.untilStopId())).findFirst()
                .orElseThrow(() -> new InvalidFieldException("untilStopId", "Choose a stop further along this route"));

        rides.findByUserIdAndEndedAtIsNull(userId).forEach(old -> {
            old.end(RideEnd.REPLACED, clock.instant());
            shared.remove(old.getId());
        });
        Ride ride = rides.save(new Ride(accounts.require(userId), route, until, request.simulated(), clock.instant()));
        shared.forgetOld(LocalDateTime.now(clock));
        shared.put(ride.getId(), route.getId(), tracker(ride, timetable), ride.isSimulated());
        return response(ride, null, shared.find(ride.getId()));
    }

    @Transactional
    public RideResponse position(Long userId, Long rideId, PositionRequest request) {
        Ride ride = require(userId, rideId);
        if (ride.getEndedAt() != null) {
            return response(ride, null, null);
        }
        Timetable timetable = timetables.of(ride.getRoute().getId());
        RideTracker tracker = shared.find(rideId);
        if (tracker == null) { // the server was restarted during the ride
            tracker = tracker(ride, timetable);
            shared.put(rideId, ride.getRoute().getId(), tracker, ride.isSimulated());
        }
        LocalDateTime now = LocalDateTime.now(clock);
        LocalDateTime when = now.minusSeconds(request.secondsAgo());
        Verdict verdict = tracker.accept(request.latitude(), request.longitude(), request.accuracy(), when);
        if (verdict == Verdict.ON_ROUTE && tracker.plannedStart() == null) {
            tracker.setPlannedStart(TripFinder.plannedStart(timetable.tripStarts(), when,
                    timetable.progress().minutesAt(tracker.metres())));
        }
        if (tracker.isVisible()) {
            ride.markHelped();
        }

        if (tracker.metres() != null && tracker.metres() >= untilMetres(ride, timetable) - ARRIVED_WITHIN_METRES) {
            ride.end(RideEnd.ARRIVED, clock.instant()); // the bus drives on, so its last sighting may fade out
        } else if ((verdict == Verdict.OFF_ROUTE || verdict == Verdict.WRONG_WAY)
                && tracker.offRouteFor(now).compareTo(LEFT_AFTER) > 0) {
            ride.end(RideEnd.LEFT_ROUTE, clock.instant());
            shared.remove(rideId);
        } else if (Duration.between(ride.getStartedAt(), clock.instant()).compareTo(LONGEST) > 0) {
            ride.end(RideEnd.TOO_LONG, clock.instant());
            shared.remove(rideId);
        }
        return response(ride, verdict, tracker);
    }

    /** Stops at once. Calling it twice is fine. */
    @Transactional
    public RideResponse stop(Long userId, Long rideId) {
        Ride ride = require(userId, rideId);
        ride.end(RideEnd.STOPPED, clock.instant());
        shared.remove(rideId);
        return response(ride, null, null);
    }

    private RideTracker tracker(Ride ride, Timetable timetable) {
        return new RideTracker(timetable.progress(), timetable.path(), LocalDateTime.now(clock),
                ride.isSimulated() ? SIMULATED_SPEED_UP : 1);
    }

    private static int untilMetres(Ride ride, Timetable timetable) {
        return timetable.stops().stream().filter(rs -> rs.getStop().getId().equals(ride.getUntilStop().getId()))
                .mapToInt(RouteStop::getMetresFromStart).max().orElseThrow();
    }

    // Someone else's ride looks exactly like one that does not exist
    private Ride require(Long userId, Long rideId) {
        return rides.findByIdAndUserId(rideId, userId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Ride not found"));
    }

    private RideResponse response(Ride ride, Verdict verdict, RideTracker tracker) {
        Double metres = tracker == null ? null : tracker.metres();
        StopPoint after = tracker == null || tracker.isVisible() ? null : tracker.visibleAfter();
        String afterName = after == null ? null : timetables.of(ride.getRoute().getId()).stops().stream()
                .filter(rs -> rs.getStop().getId() == after.stopId()).findFirst().orElseThrow().getStop().getName();
        return new RideResponse(ride.getId(), ride.getRoute().getId(), ride.getUntilStop().getId(), ride.isSimulated(),
                verdict, metres == null ? null : (int) Math.round(metres), tracker != null && tracker.isVisible(),
                afterName, ride.getEndedAt() != null, ride.getEndReason());
    }
}
