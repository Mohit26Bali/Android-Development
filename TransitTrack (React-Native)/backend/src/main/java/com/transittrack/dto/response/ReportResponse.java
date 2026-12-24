package com.transittrack.dto.response;

import java.time.Instant;
import java.util.List;

import com.transittrack.entity.IssueType;
import com.transittrack.entity.ReportStatus;
import com.transittrack.entity.ServiceReport;

/** current = riders should still see it as an alert. nextStatuses = what an operator may change it to now. */
public record ReportResponse(Long id, Long routeId, String routeNumber, String routeColor, String routeName, Long stopId,
                             String stopName, IssueType issueType, String description, Integer delayMinutes,
                             ReportStatus status, List<ReportStatus> nextStatuses, boolean current,
                             int stillTrueVotes, int noLongerVotes,
                             Instant createdAt, Instant updatedAt) {

    public static ReportResponse from(ServiceReport r, Instant now) {
        return new ReportResponse(r.getId(), r.getRoute().getId(), r.getRoute().getRouteNumber(), r.getRoute().getColor(),
                r.getRoute().getDisplayName(), r.getStop().getId(), r.getStop().getName(), r.getIssueType(),
                r.getDescription(), r.getDelayMinutes(), r.getStatus(), r.getStatus().next(), r.isCurrent(now),
                r.getStillTrueVotes(), r.getNoLongerVotes(),
                r.getCreatedAt(), r.getUpdatedAt());
    }
}
