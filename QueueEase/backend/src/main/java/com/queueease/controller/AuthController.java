package com.queueease.controller;

import com.queueease.dto.*;
import com.queueease.service.AuthService;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/auth")
public class AuthController {
    private final AuthService service;

    public AuthController(AuthService service) { this.service = service; }

    @PostMapping("/login")
    public AuthResponse login(@Valid @RequestBody LoginRequest r) { return service.login(r); }

    @PostMapping("/register") @ResponseStatus(HttpStatus.CREATED)
    public AuthResponse register(@Valid @RequestBody RegisterRequest r) { return service.register(r); }

    /** Used by the app on start to check a saved token is still valid. */
    @GetMapping("/me")
    public AuthResponse.UserInfo me(@AuthenticationPrincipal Jwt jwt) { return service.me(Long.valueOf(jwt.getSubject())); }
}
