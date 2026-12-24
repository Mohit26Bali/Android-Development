package com.eventhive.controller;

import java.util.List;

import org.springframework.http.HttpStatus;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

import com.eventhive.dto.request.EventRequest;
import com.eventhive.dto.response.EventResponse;
import com.eventhive.dto.response.PersonResponse;
import com.eventhive.entity.EventCategory;
import com.eventhive.security.CurrentUser;
import com.eventhive.service.EventService;

import jakarta.validation.Valid;

@RestController
@RequestMapping("/api/events")
public class EventController {

    private final EventService events;

    public EventController(EventService events) {
        this.events = events;
    }

    @GetMapping
    public List<EventResponse> upcoming(@AuthenticationPrincipal Jwt jwt, @RequestParam(required = false) EventCategory category,
                                        @RequestParam(required = false) String search) {
        return events.upcoming(CurrentUser.idOf(jwt), category, search);
    }

    @GetMapping("/{id}")
    public EventResponse get(@AuthenticationPrincipal Jwt jwt, @PathVariable Long id) {
        return events.get(CurrentUser.idOf(jwt), id);
    }

    // Everything below is for organisers (see SecurityConfig)

    @GetMapping("/hosting")
    public List<EventResponse> hosting(@AuthenticationPrincipal Jwt jwt) {
        return events.hosting(CurrentUser.idOf(jwt));
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public EventResponse create(@AuthenticationPrincipal Jwt jwt, @Valid @RequestBody EventRequest request) {
        return events.create(CurrentUser.idOf(jwt), request);
    }

    @PutMapping("/{id}")
    public EventResponse change(@AuthenticationPrincipal Jwt jwt, @PathVariable Long id, @Valid @RequestBody EventRequest request) {
        return events.change(CurrentUser.idOf(jwt), id, request);
    }

    @PatchMapping("/{id}/cancel")
    public EventResponse callOff(@AuthenticationPrincipal Jwt jwt, @PathVariable Long id) {
        return events.callOff(CurrentUser.idOf(jwt), id);
    }

    @GetMapping("/{id}/registrations")
    public List<PersonResponse> people(@AuthenticationPrincipal Jwt jwt, @PathVariable Long id) {
        return events.people(CurrentUser.idOf(jwt), id);
    }
}
