package com.carecircle.controller;

import com.carecircle.dto.*;
import com.carecircle.service.AuthService;
import jakarta.validation.Valid;
import java.util.List;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/auth")
public class AuthController {
    private final AuthService service;

    public AuthController(AuthService service) { this.service = service; }

    /** PUBLIC: the "who's using the app?" picker needs names and avatars before anyone is signed in. No PINs, no stats. */
    @GetMapping("/profiles")
    public List<ProfileResponse> profiles() { return service.profiles(); }

    @PostMapping("/login")
    public AuthResponse login(@Valid @RequestBody LoginRequest r) { return service.login(r); }

    /** Used by the app on start to check a saved token is still valid. */
    @GetMapping("/me")
    public ProfileResponse me(@AuthenticationPrincipal Jwt jwt) { return service.me(Long.valueOf(jwt.getSubject())); }
}
