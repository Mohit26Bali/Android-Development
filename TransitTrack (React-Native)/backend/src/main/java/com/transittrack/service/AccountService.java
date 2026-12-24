package com.transittrack.service;

import java.time.Clock;
import java.util.List;
import java.util.Locale;

import org.springframework.http.HttpStatus;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import com.transittrack.dto.request.CommuteRequest;
import com.transittrack.dto.request.LoginRequest;
import com.transittrack.dto.request.RegisterRequest;
import com.transittrack.dto.response.AuthResponse;
import com.transittrack.dto.response.ReportResponse;
import com.transittrack.dto.response.UserResponse;
import com.transittrack.entity.AppUser;
import com.transittrack.entity.Role;
import com.transittrack.exception.InvalidFieldException;
import com.transittrack.repository.AppUserRepository;
import com.transittrack.repository.RideRepository;
import com.transittrack.repository.RouteStopRepository;
import com.transittrack.repository.ServiceReportRepository;
import com.transittrack.security.JwtService;
import com.transittrack.security.LoginGuard;

@Service
public class AccountService {

    private final AppUserRepository users;
    private final RideRepository rides;
    private final RouteStopRepository routeStops;
    private final ServiceReportRepository reports;
    private final PasswordEncoder encoder;
    private final JwtService jwt;
    private final LoginGuard guard;
    private final Clock clock;
    // Compared against when an email is unknown, so the answer takes equally long either way
    private final String nobodysHash;

    public AccountService(AppUserRepository users, RideRepository rides, RouteStopRepository routeStops,
                          ServiceReportRepository reports, PasswordEncoder encoder, JwtService jwt, LoginGuard guard,
                          Clock clock) {
        this.users = users;
        this.rides = rides;
        this.routeStops = routeStops;
        this.reports = reports;
        this.encoder = encoder;
        this.jwt = jwt;
        this.guard = guard;
        this.clock = clock;
        this.nobodysHash = encoder.encode("nobody has this password");
    }

    @Transactional
    public AuthResponse register(RegisterRequest request) {
        String email = clean(request.email());
        if (users.existsByEmail(email)) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "This email already has an account. Please sign in.");
        }
        if (request.password().getBytes(java.nio.charset.StandardCharsets.UTF_8).length > 72) {
            throw new InvalidFieldException("password", "This password is too long");
        }
        AppUser user = users.saveAndFlush(new AppUser(request.name().trim(), email,
                encoder.encode(request.password()), Role.RIDER, clock.instant()));
        return new AuthResponse(jwt.tokenFor(user), UserResponse.from(user, 0));
    }

    @Transactional(readOnly = true)
    public AuthResponse login(LoginRequest request) {
        String email = clean(request.email());
        guard.check(email);
        AppUser user = users.findByEmail(email).orElse(null);
        boolean right = encoder.matches(request.password(), user == null ? nobodysHash : user.getPasswordHash());
        if (user == null || !right) {
            guard.failed(email);
            throw new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Wrong email or password");
        }
        guard.succeeded(email);
        return new AuthResponse(jwt.tokenFor(user), response(user));
    }

    @Transactional(readOnly = true)
    public UserResponse me(Long userId) {
        return response(require(userId));
    }

    @Transactional
    public UserResponse saveCommute(Long userId, CommuteRequest request) {
        if (!routeStops.existsByRouteIdAndStopId(request.routeId(), request.stopId())) {
            throw new InvalidFieldException("stopId", "This stop is not on that route");
        }
        AppUser user = require(userId);
        user.saveCommute(request.routeId(), request.stopId());
        return response(user);
    }

    @Transactional(readOnly = true)
    public List<ReportResponse> myReports(Long userId) {
        return reports.findByReporter(userId).stream().map(r -> ReportResponse.from(r, clock.instant())).toList();
    }

    /** 401 rather than 404: a token for a deleted account must sign the phone out. */
    AppUser require(Long userId) {
        return users.findById(userId).orElseThrow(() ->
                new ResponseStatusException(HttpStatus.UNAUTHORIZED, "This account no longer exists. Please sign in again."));
    }

    private UserResponse response(AppUser user) {
        return UserResponse.from(user, rides.countByUserIdAndHelpedTrueAndSimulatedFalse(user.getId()));
    }

    private static String clean(String email) {
        return email.trim().toLowerCase(Locale.ROOT);
    }
}
