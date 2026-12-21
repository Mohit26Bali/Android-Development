
package com.quickcart.quickcart_backend.controller;

import com.quickcart.quickcart_backend.dto.PushTokenRequest;
import com.quickcart.quickcart_backend.dto.PushTokenResponse;
import com.quickcart.quickcart_backend.service.PushTokenService;

import jakarta.validation.Valid;

import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/customers/me/push-tokens")
public class PushTokenController {

    private final PushTokenService pushTokenService;

    public PushTokenController(PushTokenService pushTokenService) {
        this.pushTokenService = pushTokenService;
    }

    // Register or update a customer's device push token.
    @PostMapping
    public ResponseEntity<PushTokenResponse> registerToken(
            @AuthenticationPrincipal Jwt jwt,
            @Valid @RequestBody PushTokenRequest request) {

        String email = jwt.getSubject();

        PushTokenResponse response =
                pushTokenService.registerToken(email, request);

        return ResponseEntity
                .status(HttpStatus.CREATED)
                .body(response);
    }

    // Deactivate a device token, typically during logout.
    @DeleteMapping
    public ResponseEntity<Void> deactivateToken(
            @AuthenticationPrincipal Jwt jwt,
            @RequestParam String expoPushToken) {

        String email = jwt.getSubject();

        pushTokenService.deactivateToken(email, expoPushToken);

        return ResponseEntity.noContent().build();
    }
}
