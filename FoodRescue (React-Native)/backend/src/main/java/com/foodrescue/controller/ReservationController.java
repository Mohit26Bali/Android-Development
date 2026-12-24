package com.foodrescue.controller;

import java.util.List;

import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import com.foodrescue.dto.response.ReservationResponse;
import com.foodrescue.security.CurrentUser;
import com.foodrescue.service.ReservationService;

@RestController
@RequestMapping("/api/reservations")
public class ReservationController {

    private final ReservationService reservations;

    public ReservationController(ReservationService reservations) {
        this.reservations = reservations;
    }

    /** The logged-in organisation's reservations (the organisation comes from the token). */
    @GetMapping
    public List<ReservationResponse> mine(@AuthenticationPrincipal Jwt jwt) {
        return reservations.listForOrganisation(CurrentUser.from(jwt).organisationId());
    }
}
