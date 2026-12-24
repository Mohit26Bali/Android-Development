package com.transittrack.controller;

import org.springframework.http.HttpStatus;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

import com.transittrack.dto.request.PositionRequest;
import com.transittrack.dto.request.StartRideRequest;
import com.transittrack.dto.response.RideResponse;
import com.transittrack.security.CurrentUser;
import com.transittrack.service.RideService;

import jakarta.validation.Valid;

/** "I'm on board". Needs an account, so that made-up buses can be traced and stopped. */
@RestController
@RequestMapping("/api/rides")
public class RideController {

    private final RideService rides;

    public RideController(RideService rides) {
        this.rides = rides;
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public RideResponse start(@AuthenticationPrincipal Jwt jwt, @Valid @RequestBody StartRideRequest request) {
        return rides.start(CurrentUser.idOf(jwt), request);
    }

    /** Send about every 5 seconds. The answer says whether it was usable and whether sharing has ended. */
    @PostMapping("/{id}/position")
    public RideResponse position(@AuthenticationPrincipal Jwt jwt, @PathVariable Long id,
                                 @Valid @RequestBody PositionRequest request) {
        return rides.position(CurrentUser.idOf(jwt), id, request);
    }

    @DeleteMapping("/{id}")
    public RideResponse stop(@AuthenticationPrincipal Jwt jwt, @PathVariable Long id) {
        return rides.stop(CurrentUser.idOf(jwt), id);
    }
}
