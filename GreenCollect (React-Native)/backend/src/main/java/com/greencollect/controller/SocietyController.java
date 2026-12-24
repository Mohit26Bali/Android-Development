package com.greencollect.controller;

import java.time.YearMonth;
import java.util.List;

import org.springframework.http.HttpStatus;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

import com.greencollect.dto.request.PickupDayRequest;
import com.greencollect.dto.response.CollectorResponse;
import com.greencollect.dto.response.MonthReportResponse;
import com.greencollect.dto.response.PickupDayResponse;
import com.greencollect.security.CurrentUser;
import com.greencollect.service.PickupDayService;
import com.greencollect.service.ReportService;
import com.greencollect.service.StatusService;

import jakarta.validation.Valid;

/** For a society's manager, except the list of pickup days, which everybody signed in may read (see SecurityConfig). */
@RestController
@RequestMapping("/api")
public class SocietyController {

    public record DayConfirmed(int confirmed) {
    }

    private final PickupDayService days;
    private final StatusService statuses;
    private final ReportService reports;

    public SocietyController(PickupDayService days, StatusService statuses, ReportService reports) {
        this.days = days;
        this.statuses = statuses;
        this.reports = reports;
    }

    @GetMapping("/pickup-days")
    public List<PickupDayResponse> upcoming(@AuthenticationPrincipal Jwt jwt) {
        return days.upcoming(CurrentUser.idOf(jwt));
    }

    @PostMapping("/pickup-days")
    @ResponseStatus(HttpStatus.CREATED)
    public PickupDayResponse add(@AuthenticationPrincipal Jwt jwt, @Valid @RequestBody PickupDayRequest request) {
        return days.add(CurrentUser.idOf(jwt), request);
    }

    @DeleteMapping("/pickup-days/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void remove(@AuthenticationPrincipal Jwt jwt, @PathVariable Long id) {
        days.remove(CurrentUser.idOf(jwt), id);
    }

    /** The collector confirms everybody on one day at once. */
    @PostMapping("/pickup-days/{id}/schedule")
    public DayConfirmed scheduleDay(@AuthenticationPrincipal Jwt jwt, @PathVariable Long id) {
        return new DayConfirmed(statuses.scheduleDay(CurrentUser.idOf(jwt), id));
    }

    @GetMapping("/collectors")
    public List<CollectorResponse> collectors() {
        return days.collectors();
    }

    /** ?month=2026-12, default the current month. */
    @GetMapping("/society/report")
    public MonthReportResponse report(@AuthenticationPrincipal Jwt jwt, @RequestParam(required = false) YearMonth month) {
        return reports.month(CurrentUser.idOf(jwt), month);
    }
}
