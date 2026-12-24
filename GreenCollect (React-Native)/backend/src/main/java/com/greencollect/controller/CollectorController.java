package com.greencollect.controller;

import java.time.LocalDate;
import java.util.List;

import org.springframework.http.HttpStatus;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

import com.greencollect.dto.request.PositionRequest;
import com.greencollect.dto.response.CollectionResponse;
import com.greencollect.security.CurrentUser;
import com.greencollect.service.CollectionService;
import com.greencollect.service.LiveService;

import jakarta.validation.Valid;

@RestController
@RequestMapping("/api/collector")
public class CollectorController {

    private final CollectionService collections;
    private final LiveService live;

    public CollectorController(CollectionService collections, LiveService live) {
        this.collections = collections;
        this.live = live;
    }

    /** Stops for ?date=2026-12-24 (default today), including unfinished ones from earlier days. */
    @GetMapping("/stops")
    public List<CollectionResponse> stops(@AuthenticationPrincipal Jwt jwt, @RequestParam(required = false) LocalDate date) {
        return collections.stops(CurrentUser.idOf(jwt), date);
    }

    /** Sent every few seconds during a round; the first one starts it. 409 once the round has ended. */
    @PutMapping("/position")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void position(@AuthenticationPrincipal Jwt jwt, @Valid @RequestBody PositionRequest position) {
        live.report(CurrentUser.idOf(jwt), position);
    }

    @DeleteMapping("/position")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void end(@AuthenticationPrincipal Jwt jwt, @RequestParam String roundKey) {
        live.end(CurrentUser.idOf(jwt), roundKey);
    }
}
