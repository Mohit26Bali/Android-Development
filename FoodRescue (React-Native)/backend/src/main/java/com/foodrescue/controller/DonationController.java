package com.foodrescue.controller;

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
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

import com.foodrescue.dto.request.CreateDonationRequest;
import com.foodrescue.dto.request.ReserveRequest;
import com.foodrescue.dto.response.DonationResponse;
import com.foodrescue.dto.response.ReservationResponse;
import com.foodrescue.entity.DonationCategory;
import com.foodrescue.security.CurrentUser;
import com.foodrescue.service.DonationService;
import com.foodrescue.service.ReservationService;

import jakarta.validation.Valid;

@RestController
@RequestMapping("/api/donations")
public class DonationController {

    private final DonationService donations;
    private final ReservationService reservations;

    public DonationController(DonationService donations, ReservationService reservations) {
        this.donations = donations;
        this.reservations = reservations;
    }

    /** Available donations, optional ?category=BAKERY. */
    @GetMapping
    public List<DonationResponse> list(@RequestParam(required = false) DonationCategory category) {
        return donations.listAvailable(category);
    }

    /** The donor's own donations with their status (AVAILABLE, RESERVED, COMPLETED). */
    @GetMapping("/mine")
    public List<DonationResponse> mine(@AuthenticationPrincipal Jwt jwt) {
        return donations.listMine(CurrentUser.from(jwt).id());
    }

    /** Operator only: reserved donations that still need to be completed. */
    @GetMapping("/reserved")
    public List<DonationResponse> reserved() {
        return donations.listReserved();
    }

    @GetMapping("/{id}")
    public DonationResponse get(@PathVariable Long id) {
        return donations.get(id);
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public DonationResponse create(@AuthenticationPrincipal Jwt jwt,
                                   @Valid @RequestBody CreateDonationRequest request) {
        return donations.create(CurrentUser.from(jwt), request);
    }

    /** Reserve for the logged-in organisation. 409 if someone else got it first. */
    @PostMapping("/{id}/reserve")
    @ResponseStatus(HttpStatus.CREATED)
    public ReservationResponse reserve(@PathVariable Long id, @AuthenticationPrincipal Jwt jwt,
                                       @Valid @RequestBody(required = false) ReserveRequest request) {
        return reservations.reserve(id, CurrentUser.from(jwt).organisationId(), request);
    }

    /** Operator marks a reserved donation as picked up. */
    @PatchMapping("/{id}/complete")
    public DonationResponse complete(@PathVariable Long id) {
        return donations.complete(id);
    }
}
