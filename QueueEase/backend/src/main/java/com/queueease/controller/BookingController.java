package com.queueease.controller;

import com.queueease.dto.*;
import com.queueease.service.BookingService;
import jakarta.validation.Valid;
import java.util.List;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/bookings")
public class BookingController {
    private final BookingService service;

    public BookingController(BookingService service) { this.service = service; }

    private static Long uid(Jwt jwt) { return Long.valueOf(jwt.getSubject()); }

    @PostMapping @ResponseStatus(HttpStatus.CREATED)
    public BookingResponse create(@Valid @RequestBody BookingRequest r, @AuthenticationPrincipal Jwt jwt) { return service.create(uid(jwt), r); }

    /** Own bookings. Optional ?mobile= must equal your own number (403 otherwise). */
    @GetMapping
    public List<BookingResponse> list(@RequestParam(required = false) String mobile, @AuthenticationPrincipal Jwt jwt) { return service.list(uid(jwt), mobile); }

    @GetMapping("/{id}")
    public BookingResponse get(@PathVariable Long id, @AuthenticationPrincipal Jwt jwt) { return service.get(uid(jwt), id); }

    @PatchMapping("/{id}/cancel")
    public BookingResponse cancel(@PathVariable Long id, @AuthenticationPrincipal Jwt jwt) { return service.cancel(uid(jwt), id); }
}
