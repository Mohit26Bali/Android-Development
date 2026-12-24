package com.transittrack.config.seed;

import java.time.Clock;
import java.time.Duration;
import java.time.Instant;

import org.springframework.stereotype.Component;

import com.transittrack.entity.BusRoute;
import com.transittrack.entity.IssueType;
import com.transittrack.entity.ReportStatus;
import com.transittrack.entity.ReportStatusHistory;
import com.transittrack.entity.RouteStop;
import com.transittrack.entity.ServiceReport;
import com.transittrack.repository.BusRouteRepository;
import com.transittrack.repository.ReportStatusHistoryRepository;
import com.transittrack.repository.RouteStopRepository;
import com.transittrack.repository.ServiceReportRepository;

/** A few sample reports, one or more in each status. */
@Component
public class ReportSeed {

    private final BusRouteRepository routes;
    private final RouteStopRepository routeStops;
    private final ServiceReportRepository reports;
    private final ReportStatusHistoryRepository history;
    private final Clock clock;

    public ReportSeed(BusRouteRepository routes, RouteStopRepository routeStops, ServiceReportRepository reports,
                      ReportStatusHistoryRepository history, Clock clock) {
        this.routes = routes;
        this.routeStops = routeStops;
        this.reports = reports;
        this.history = history;
        this.clock = clock;
    }

    void run() {
        report("S3", 3, IssueType.MISSED_STOP, null, 60 * 50, ReportStatus.RESOLVED,
                "Bus did not stop although two of us were waiting with our hands out.",
                "Spoke to the driver. Stop reminder added to the duty sheet.");
        report("S1", 5, IssueType.OTHER, null, 60 * 26, ReportStatus.IN_REVIEW,
                "The back door does not close fully and rattles for the whole ride.", null);
        report("S4", 1, IssueType.DELAY, 15, 60 * 5, ReportStatus.OPEN,
                "Left Andheri Station about 15 minutes late.", null);
        report("S2", 3, IssueType.OVERCROWDING, null, 12, ReportStatus.OPEN,
                "Full from Shivaji Park, people standing on the steps.", null);
    }

    private void report(String routeNumber, int stopSequence, IssueType type, Integer delay, long minutesAgo,
                        ReportStatus status, String description, String closingNote) {
        BusRoute route = routes.findByActiveTrueOrderByRouteNumber().stream()
                .filter(r -> r.getRouteNumber().equals(routeNumber)).findFirst().orElseThrow();
        RouteStop at = routeStops.findOrdered(route.getId()).get(stopSequence - 1);
        Instant when = clock.instant().minus(Duration.ofMinutes(minutesAgo));
        ServiceReport report = new ServiceReport(route, at.getStop(), type, description, delay, null, when);
        reports.save(report);
        history.save(new ReportStatusHistory(report, null, ReportStatus.OPEN, null, when));

        // Walk through the allowed steps, 20 minutes apart
        while (report.getStatus() != status) {
            ReportStatus from = report.getStatus();
            ReportStatus to = from.next().get(0);
            when = when.plus(Duration.ofMinutes(20));
            report.moveTo(to, when);
            history.save(new ReportStatusHistory(report, from, to, to == ReportStatus.RESOLVED ? closingNote : null, when));
        }
        reports.save(report);
    }
}
