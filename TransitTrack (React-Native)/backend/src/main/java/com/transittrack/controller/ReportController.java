package com.transittrack.controller;

import java.util.List;
import java.util.Optional;

import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import com.transittrack.dto.request.CreateReportRequest;
import com.transittrack.dto.request.UpdateStatusRequest;
import com.transittrack.dto.request.VoteRequest;
import com.transittrack.dto.response.ReportCreatedResponse;
import com.transittrack.dto.response.ReportDetailsResponse;
import com.transittrack.dto.response.ReportResponse;
import com.transittrack.entity.ReportStatus;
import com.transittrack.security.CurrentUser;
import com.transittrack.service.ReportService;

import jakarta.validation.Valid;

@RestController
@RequestMapping("/api/reports")
public class ReportController {

    private final ReportService reports;

    public ReportController(ReportService reports) {
        this.reports = reports;
    }

    /** 201 for a new report, 200 if this phone already sent the same one (same clientKey). */
    @PostMapping
    public ResponseEntity<ReportCreatedResponse> create(@AuthenticationPrincipal Jwt jwt,
                                                        @Valid @RequestBody CreateReportRequest request) {
        Optional<ReportResponse> earlier = reports.alreadySent(request.clientKey());
        ReportResponse report = earlier.orElseGet(() -> reports.create(request, CurrentUser.idOf(jwt)));
        String message = "Report " + report.id() + " received. Riders on route " + report.routeNumber()
                + " can see it now.";
        return ResponseEntity.status(earlier.isPresent() ? HttpStatus.OK : HttpStatus.CREATED)
                .body(new ReportCreatedResponse(message, report));
    }

    /** Newest first, optional ?status=OPEN and ?routeId=1. */
    @GetMapping
    public List<ReportResponse> list(@RequestParam(required = false) ReportStatus status,
                                     @RequestParam(required = false) Long routeId) {
        return reports.list(status, routeId);
    }

    @GetMapping("/{id}")
    public ReportDetailsResponse details(@PathVariable Long id) {
        return reports.details(id);
    }

    /** "Still true" or "not any more", from a rider. 409 if the alert has already ended. */
    @PostMapping("/{id}/votes")
    public ReportResponse vote(@PathVariable Long id, @Valid @RequestBody VoteRequest request) {
        return reports.vote(id, request);
    }

    /** Only for an operator (see SecurityConfig). */
    @PatchMapping("/{id}/status")
    public ReportDetailsResponse updateStatus(@PathVariable Long id, @Valid @RequestBody UpdateStatusRequest request) {
        return reports.updateStatus(id, request);
    }
}
