package com.transittrack.service;

import java.time.Clock;
import java.time.Duration;
import java.time.Instant;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.List;

import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import com.transittrack.dto.request.CrowdRequest;
import com.transittrack.dto.response.CrowdResponse;
import com.transittrack.dto.response.ReportResponse;
import com.transittrack.entity.BusRoute;
import com.transittrack.entity.CrowdLevel;
import com.transittrack.entity.CrowdReport;
import com.transittrack.entity.IssueType;
import com.transittrack.repository.CrowdReportRepository;

/** How full the bus is, according to riders. */
@Service
public class CrowdService {

    // A bus fills and empties quickly, so older answers say nothing
    static final Duration COUNTS_FOR = Duration.ofMinutes(15);
    private static final int NEWEST = 5;

    private record Said(CrowdLevel level, Instant when) {
    }

    private final CrowdReportRepository crowd;
    private final RouteService routes;
    private final ReportService reports;
    private final Clock clock;

    public CrowdService(CrowdReportRepository crowd, RouteService routes, ReportService reports, Clock clock) {
        this.crowd = crowd;
        this.routes = routes;
        this.reports = reports;
        this.clock = clock;
    }

    @Transactional
    public CrowdResponse say(Long routeId, CrowdRequest request) {
        BusRoute route = routes.require(routeId);
        if (!route.isActive()) {
            throw new ResponseStatusException(HttpStatus.CONFLICT,
                    "Route " + route.getRouteNumber() + " is not running at the moment");
        }
        CrowdReport answer = crowd.findByRouteIdAndDeviceKey(routeId, request.deviceKey())
                .orElseGet(() -> new CrowdReport(route, request.deviceKey()));
        answer.say(request.level(), clock.instant());
        crowd.saveAndFlush(answer);
        return now(routeId, reports.current(routeId));
    }

    /**
     * The middle answer of the five newest, so one wrong tap does not decide.
     * A current "too full" report counts as an answer too. Null when nobody said anything recently.
     */
    @Transactional(readOnly = true)
    public CrowdResponse now(Long routeId, List<ReportResponse> alerts) {
        Instant now = clock.instant();
        Instant since = now.minus(COUNTS_FOR);
        List<Said> said = new ArrayList<>();
        crowd.findByRouteIdAndReportedAtAfter(routeId, since)
                .forEach(c -> said.add(new Said(c.getLevel(), c.getReportedAt())));
        alerts.stream().filter(r -> r.issueType() == IssueType.OVERCROWDING && r.createdAt().isAfter(since))
                .forEach(r -> said.add(new Said(CrowdLevel.FULL, r.createdAt())));
        if (said.isEmpty()) {
            return null;
        }
        said.sort(Comparator.comparing(Said::when).reversed());
        List<CrowdLevel> newest = said.stream().limit(NEWEST).map(Said::level).sorted().toList();
        return new CrowdResponse(newest.get(newest.size() / 2), said.size(),
                (int) Duration.between(said.get(0).when(), now).toMinutes());
    }
}
