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

import com.venuehub.dto.request.ReserveRequest;
import com.venuehub.dto.response.ReservationResponse;
import com.venuehub.security.CurrentUser;
import com.venuehub.service.ReservationService;

import jakarta.validation.Valid;

/** Members only (see SecurityConfig). The member is always the one in the token. */
@RestController
@RequestMapping("/api/v1/reservations")
public class ReservationController {

    private final ReservationService reservations;

    public ReservationController(ReservationService reservations) {
        this.reservations = reservations;
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public ReservationResponse reserve(@AuthenticationPrincipal Jwt jwt, @Valid @RequestBody ReserveRequest request) {
        return reservations.reserve(request, CurrentUser.from(jwt).id());
    }

    @GetMapping("/me")
    public List<ReservationResponse> mine(@AuthenticationPrincipal Jwt jwt) {
        return reservations.mine(CurrentUser.from(jwt).id());
    }

    @PatchMapping("/{id}/cancel")
    public ReservationResponse cancel(@AuthenticationPrincipal Jwt jwt, @PathVariable Long id) {
        return reservations.cancel(id, CurrentUser.from(jwt).id());
    }
}
