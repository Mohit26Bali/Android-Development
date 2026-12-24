package com.transittrack.controller;

import java.util.List;

import org.springframework.http.HttpStatus;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

import com.transittrack.dto.request.CommuteRequest;
import com.transittrack.dto.request.LoginRequest;
import com.transittrack.dto.request.RegisterRequest;
import com.transittrack.dto.response.AuthResponse;
import com.transittrack.dto.response.ReportResponse;
import com.transittrack.dto.response.UserResponse;
import com.transittrack.security.CurrentUser;
import com.transittrack.service.AccountService;

import jakarta.validation.Valid;

@RestController
@RequestMapping("/api")
public class AccountController {

    private final AccountService accounts;

    public AccountController(AccountService accounts) {
        this.accounts = accounts;
    }

    @PostMapping("/auth/register")
    @ResponseStatus(HttpStatus.CREATED)
    public AuthResponse register(@Valid @RequestBody RegisterRequest request) {
        return accounts.register(request);
    }

    /** 401 for a wrong email or password, 429 after five wrong tries. */
    @PostMapping("/auth/login")
    public AuthResponse login(@Valid @RequestBody LoginRequest request) {
        return accounts.login(request);
    }

    @GetMapping("/me")
    public UserResponse me(@AuthenticationPrincipal Jwt jwt) {
        return accounts.me(CurrentUser.idOf(jwt));
    }

    @PutMapping("/me/commute")
    public UserResponse saveCommute(@AuthenticationPrincipal Jwt jwt, @Valid @RequestBody CommuteRequest request) {
        return accounts.saveCommute(CurrentUser.idOf(jwt), request);
    }

    @GetMapping("/me/reports")
    public List<ReportResponse> myReports(@AuthenticationPrincipal Jwt jwt) {
        return accounts.myReports(CurrentUser.idOf(jwt));
    }
}
