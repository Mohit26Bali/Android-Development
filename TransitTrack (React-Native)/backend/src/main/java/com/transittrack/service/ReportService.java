package com.transittrack.service;

import java.time.Clock;
import java.time.Instant;
import java.util.List;
import java.util.Map;
import java.util.Optional;

import org.springframework.data.domain.Limit;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import com.transittrack.dto.request.CreateReportRequest;
import com.transittrack.dto.request.UpdateStatusRequest;
import com.transittrack.dto.request.VoteRequest;
import com.transittrack.dto.response.ReportDetailsResponse;
import com.transittrack.dto.response.ReportDetailsResponse.HistoryItem;
import com.transittrack.dto.response.ReportResponse;
import com.transittrack.entity.BusRoute;
import com.transittrack.entity.BusStop;
import com.transittrack.entity.IssueType;
import com.transittrack.entity.ReportStatus;
import com.transittrack.entity.ReportStatusHistory;
import com.transittrack.entity.ReportVote;
import com.transittrack.entity.ServiceReport;
import com.transittrack.exception.InvalidFieldException;
import com.transittrack.repository.BusRouteRepository;
import com.transittrack.repository.BusStopRepository;
import com.transittrack.repository.ReportStatusHistoryRepository;
import com.transittrack.repository.ReportVoteRepository;
import com.transittrack.repository.RouteStopRepository;
import com.transittrack.repository.ServiceReportRepository;

@Service
public class ReportService {

    private static final Limit MAX_LISTED = Limit.of(200);

    private final ServiceReportRepository reports;
    private final ReportStatusHistoryRepository history;
    private final ReportVoteRepository votes;
    private final BusRouteRepository routes;
    private final BusStopRepository stops;
    private final RouteStopRepository routeStops;
    private final Clock clock;

    public ReportService(ServiceReportRepository reports, ReportStatusHistoryRepository history,
                         ReportVoteRepository votes,
                         BusRouteRepository routes, BusStopRepository stops, RouteStopRepository routeStops,
                         Clock clock) {
        this.reports = reports;
        this.history = history;
        this.votes = votes;
        this.routes = routes;
        this.stops = stops;
        this.routeStops = routeStops;
        this.clock = clock;
    }

    /** A report this phone already sent with the same key, so a retry does not create a second one. */
    @Transactional(readOnly = true)
    public Optional<ReportResponse> alreadySent(String clientKey) {
        return clientKey == null ? Optional.empty()
                : reports.findByClientKey(clientKey).map(r -> ReportResponse.from(r, clock.instant()));
    }

    @Transactional
    public ReportResponse create(CreateReportRequest request, Long reporterId) {
        BusRoute route = routes.findById(request.routeId())
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Route not found"));
        BusStop stop = stops.findById(request.stopId())
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Stop not found"));
        if (!route.isActive()) {
            throw new ResponseStatusException(HttpStatus.CONFLICT,
                    "Route " + route.getRouteNumber() + " is not running at the moment");
        }
        if (!routeStops.existsByRouteIdAndStopId(route.getId(), stop.getId())) {
            throw new InvalidFieldException("stopId",
                    stop.getName() + " is not on route " + route.getRouteNumber());
        }
        if (request.delayMinutes() != null && request.issueType() != IssueType.DELAY) {
            throw new InvalidFieldException("delayMinutes", "Minutes can only be given for a delay");
        }
        Instant now = clock.instant();
        ServiceReport report = new ServiceReport(route, stop, request.issueType(),
                request.description().trim(), request.delayMinutes(), request.clientKey(), now);
        report.setReporterId(reporterId);
        reports.save(report);
        history.save(new ReportStatusHistory(report, null, ReportStatus.OPEN, null, now));
        return ReportResponse.from(report, now);
    }

    @Transactional(readOnly = true)
    public List<ReportResponse> list(ReportStatus status, Long routeId) {
        if (routeId != null && !routes.existsById(routeId)) {
            throw new ResponseStatusException(HttpStatus.NOT_FOUND, "Route not found");
        }
        Instant now = clock.instant();
        return reports.search(status, routeId, MAX_LISTED).stream().map(r -> ReportResponse.from(r, now)).toList();
    }

    /** Reports riders should see as alerts right now. A null routeId means all routes. */
    @Transactional(readOnly = true)
    public List<ReportResponse> current(Long routeId) {
        Instant now = clock.instant();
        return reports.findCurrent(now, routeId).stream()
                .map(r -> ReportResponse.from(r, now)).toList();
    }

    @Transactional(readOnly = true)
    public ReportDetailsResponse details(Long id) {
        ServiceReport report = reports.findDetailed(id).orElseThrow(ReportService::notFound);
        return new ReportDetailsResponse(ReportResponse.from(report, clock.instant()),
                history.findByReportIdOrderById(id).stream().map(HistoryItem::from).toList());
    }

    /** Moves a report one step along OPEN -> IN_REVIEW -> RESOLVED and records it. Anything else is a 409. */
    @Transactional
    public ReportDetailsResponse updateStatus(Long id, UpdateStatusRequest request) {
        ServiceReport report = reports.findByIdForUpdate(id).orElseThrow(ReportService::notFound);
        ReportStatus from = report.getStatus();
        ReportStatus to = request.status();
        if (!from.next().contains(to)) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, whyNot(from, to));
        }
        Instant now = clock.instant();
        report.moveTo(to, now);
        String note = request.note() == null || request.note().isBlank() ? null : request.note().trim();
        history.save(new ReportStatusHistory(report, from, to, note, now));
        return details(id);
    }

    /** A rider says whether a current alert is still true. One vote per phone; voting again changes it. */
    @Transactional
    public ReportResponse vote(Long id, VoteRequest request) {
        ServiceReport report = reports.findByIdForUpdate(id).orElseThrow(ReportService::notFound);
        Instant now = clock.instant();
        if (!report.isCurrent(now)) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "This alert has already ended.");
        }
        ReportVote vote = votes.findByReportIdAndDeviceKey(id, request.deviceKey())
                .orElseGet(() -> new ReportVote(report, request.deviceKey()));
        vote.setConfirms(request.stillTrue());
        votes.saveAndFlush(vote);
        report.countVotes(votes.countByReportIdAndConfirms(id, true), votes.countByReportIdAndConfirms(id, false),
                request.stillTrue(), now);
        return ReportResponse.from(report, now);
    }

    private static final Map<ReportStatus, String> WORDS = Map.of(
            ReportStatus.OPEN, "open", ReportStatus.IN_REVIEW, "in review", ReportStatus.RESOLVED, "resolved");

    private static String whyNot(ReportStatus from, ReportStatus to) {
        if (from == to) {
            return "This report is already " + WORDS.get(from) + ".";
        }
        if (from == ReportStatus.RESOLVED) {
            return "This report is resolved and can no longer be changed.";
        }
        return "A report that is " + WORDS.get(from) + " cannot become " + WORDS.get(to)
                + ". The next step is " + WORDS.get(from.next().get(0)) + ".";
    }

    private static ResponseStatusException notFound() {
        return new ResponseStatusException(HttpStatus.NOT_FOUND, "Report not found");
    }
}
