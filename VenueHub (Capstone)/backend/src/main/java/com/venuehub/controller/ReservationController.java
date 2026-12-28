package com.venuehub.controller;

import java.util.List;

import org.springframework.http.HttpStatus;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

import com.venuehub.dto.request.RescheduleRequest;
import com.venuehub.dto.request.ReserveRequest;
import com.venuehub.dto.request.UpdateReservationRequest;
import com.venuehub.dto.response.LimitUsageResponse;
import com.venuehub.dto.response.PaymentResponse;
import com.venuehub.dto.response.ReservationResponse;
import com.venuehub.security.CurrentUser;
import com.venuehub.dto.response.ActivityResponse;
import com.venuehub.service.AnalyticsService;
import com.venuehub.service.BookingLimitService;
import com.venuehub.service.PaymentService;
import com.venuehub.service.ReservationService;

import jakarta.validation.Valid;

/** Members only (see SecurityConfig). The member is always the one in the token. */
@RestController
@RequestMapping("/api/v1/reservations")
public class ReservationController {

    private final ReservationService reservations;
    private final BookingLimitService limits;
    private final PaymentService payments;
    private final AnalyticsService analytics;

    public ReservationController(ReservationService reservations, BookingLimitService limits, PaymentService payments, AnalyticsService analytics) {
        this.analytics = analytics;
        this.payments = payments;
        this.reservations = reservations;
        this.limits = limits;
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public ReservationResponse reserve(@AuthenticationPrincipal Jwt jwt, @Valid @RequestBody ReserveRequest request) {
        return reservations.reserve(request, CurrentUser.from(jwt).id());
    }

    /** How much of my weekly, monthly and yearly allowance is used (only the limits that are switched on). */
    @GetMapping("/usage")
    public List<LimitUsageResponse> usage(@AuthenticationPrincipal Jwt jwt) {
        return limits.usage(CurrentUser.from(jwt).id());
    }

    /** My numbers: bookings, upcoming, hours, money spent, the facility I book most. */
    @GetMapping("/me/stats")
    public ActivityResponse myStats(@AuthenticationPrincipal Jwt jwt) {
        return analytics.activity(CurrentUser.from(jwt).id());
    }

    @GetMapping("/me")
    public List<ReservationResponse> mine(@AuthenticationPrincipal Jwt jwt) {
        return reservations.mine(CurrentUser.from(jwt).id());
    }

    /** Change attendees and note of my booking. */
    @PatchMapping("/{id}")
    public ReservationResponse update(@AuthenticationPrincipal Jwt jwt, @PathVariable Long id,
                                      @Valid @RequestBody UpdateReservationRequest request) {
        return reservations.update(id, CurrentUser.from(jwt).id(), request);
    }

    /** Move my booking to another slot at the same facility. */
    @PatchMapping("/{id}/reschedule")
    public ReservationResponse reschedule(@AuthenticationPrincipal Jwt jwt, @PathVariable Long id,
                                          @Valid @RequestBody RescheduleRequest request) {
        return reservations.reschedule(id, CurrentUser.from(jwt).id(), request);
    }

    /** Opens (or reuses) the payment order of my unpaid booking. */
    @PostMapping("/{id}/pay")
    public PaymentResponse pay(@AuthenticationPrincipal Jwt jwt, @PathVariable Long id) {
        return payments.start(id, CurrentUser.from(jwt).id());
    }

    /** Pays with the demo provider (no real money). Exists only while the demo provider is on. */
    @PostMapping("/{id}/demo-pay")
    public ReservationResponse demoPay(@AuthenticationPrincipal Jwt jwt, @PathVariable Long id) {
        Long memberId = CurrentUser.from(jwt).id();
        payments.demoPay(id, memberId);
        return reservations.mineById(id, memberId);
    }

    @PatchMapping("/{id}/cancel")
    public ReservationResponse cancel(@AuthenticationPrincipal Jwt jwt, @PathVariable Long id) {
        return reservations.cancel(id, CurrentUser.from(jwt).id());
    }
}
