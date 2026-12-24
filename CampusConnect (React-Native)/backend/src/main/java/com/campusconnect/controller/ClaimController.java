package com.campusconnect.controller;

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
import org.springframework.web.bind.annotation.RestController;

import jakarta.validation.Valid;

import com.campusconnect.dto.request.ClaimRequest;
import com.campusconnect.dto.request.HandoverRequest;
import com.campusconnect.dto.request.ReviewRequest;
import com.campusconnect.dto.response.ClaimResponse;
import com.campusconnect.dto.response.ClaimedResponse;
import com.campusconnect.dto.response.DeskResponse;
import com.campusconnect.dto.response.ItemDetailsResponse;
import com.campusconnect.security.CurrentUser;
import com.campusconnect.service.ClaimService;
import com.campusconnect.service.ItemService;

@RestController
@RequestMapping("/api")
public class ClaimController {

    private final ClaimService claims;
    private final ItemService items;

    public ClaimController(ClaimService claims, ItemService items) {
        this.claims = claims;
        this.items = items;
    }

    @PostMapping("/items/{id}/claims")
    public ResponseEntity<ClaimedResponse> submit(@AuthenticationPrincipal Jwt jwt, @PathVariable Long id, @Valid @RequestBody ClaimRequest request) {
        return claims.alreadySent(CurrentUser.idOf(jwt), request.clientKey()).map(ResponseEntity::ok)
                .orElseGet(() -> ResponseEntity.status(HttpStatus.CREATED).body(claims.submit(CurrentUser.idOf(jwt), id, request)));
    }

    @GetMapping("/claims/mine")
    public List<ClaimResponse> mine(@AuthenticationPrincipal Jwt jwt) {
        return claims.mine(CurrentUser.idOf(jwt));
    }

    @GetMapping("/claims/by-reference/{reference}")
    public ClaimResponse byReference(@PathVariable String reference) {
        return claims.byReference(reference);
    }

    // Everything below is for the desk (see SecurityConfig)

    @GetMapping("/items/{id}/claims")
    public List<ClaimResponse> forItem(@AuthenticationPrincipal Jwt jwt, @PathVariable Long id) {
        return claims.forItem(CurrentUser.idOf(jwt), id);
    }

    @PatchMapping("/claims/{id}/status")
    public ClaimResponse review(@AuthenticationPrincipal Jwt jwt, @PathVariable Long id, @Valid @RequestBody ReviewRequest request) {
        return claims.review(CurrentUser.idOf(jwt), id, request.status(), request.note());
    }

    @PostMapping("/claims/{id}/handover")
    public ClaimResponse handOver(@AuthenticationPrincipal Jwt jwt, @PathVariable Long id, @Valid @RequestBody HandoverRequest request) {
        return claims.handOver(CurrentUser.idOf(jwt), id, request.code());
    }

    @GetMapping("/desk")
    public DeskResponse desk(@AuthenticationPrincipal Jwt jwt) {
        return claims.desk(CurrentUser.idOf(jwt));
    }

    @PostMapping("/desk/items/{id}/received")
    public ItemDetailsResponse received(@AuthenticationPrincipal Jwt jwt, @PathVariable Long id) {
        return items.receive(CurrentUser.idOf(jwt), id);
    }
}
