package com.eventhive.controller;

import java.util.List;

import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import com.eventhive.dto.request.RegistrationRequest;
import com.eventhive.dto.response.RegistrationResponse;
import com.eventhive.security.CurrentUser;
import com.eventhive.service.RegistrationService;

import jakarta.validation.Valid;

@RestController
@RequestMapping("/api")
public class RegistrationController {

    private final RegistrationService registrations;

    public RegistrationController(RegistrationService registrations) {
        this.registrations = registrations;
    }

    /** 201 for a new registration, 200 with the same one when a retry arrives twice, 409 for full or already registered. */
    @PostMapping("/events/{id}/register")
    public ResponseEntity<RegistrationResponse> register(@AuthenticationPrincipal Jwt jwt, @PathVariable Long id,
                                                         @Valid @RequestBody RegistrationRequest request) {
        Long userId = CurrentUser.idOf(jwt);
        return registrations.alreadySent(userId, request.clientKey()).map(ResponseEntity::ok)
                .orElseGet(() -> ResponseEntity.status(HttpStatus.CREATED).body(registrations.register(userId, id, request)));
    }

    @GetMapping("/registrations")
    public List<RegistrationResponse> mine(@AuthenticationPrincipal Jwt jwt, @RequestParam(required = false) String contact) {
        return registrations.mine(CurrentUser.idOf(jwt), contact);
    }

    @PatchMapping("/registrations/{id}/cancel")
    public RegistrationResponse cancel(@AuthenticationPrincipal Jwt jwt, @PathVariable Long id) {
        return registrations.cancel(CurrentUser.idOf(jwt), id);
    }
}
