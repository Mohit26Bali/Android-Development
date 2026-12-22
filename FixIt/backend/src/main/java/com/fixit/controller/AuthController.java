package com.fixit.controller;

import com.fixit.dto.*;
import com.fixit.entity.Role;
import com.fixit.service.AuthService;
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

    /** Used by the app on start to check a saved token is still valid; also reports the token's active role. */
    @GetMapping("/me")
    public AuthResponse.UserInfo me(@AuthenticationPrincipal Jwt jwt) {
        return service.me(Long.valueOf(jwt.getSubject()), Role.valueOf(jwt.getClaimAsString("role")));
    }

    /** Demo role toggle: returns a NEW token acting as the requested role (403 unless the account holds that role). */
    @PostMapping("/switch-role")
    public AuthResponse switchRole(@Valid @RequestBody SwitchRoleRequest r, @AuthenticationPrincipal Jwt jwt) {
        return service.switchRole(Long.valueOf(jwt.getSubject()), Role.valueOf(r.role()));
    }
}
