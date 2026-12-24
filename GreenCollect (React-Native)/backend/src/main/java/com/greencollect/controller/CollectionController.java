package com.greencollect.controller;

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

import com.greencollect.dto.request.BookRequest;
import com.greencollect.dto.request.MissedRequest;
import com.greencollect.dto.request.UpdateStatusRequest;
import com.greencollect.dto.request.WeighInRequest;
import com.greencollect.dto.response.BookedResponse;
import com.greencollect.dto.response.CollectionResponse;
import com.greencollect.dto.response.DetailsResponse;
import com.greencollect.dto.response.LiveResponse;
import com.greencollect.dto.response.SummaryResponse;
import com.greencollect.entity.CollectionStatus;
import com.greencollect.security.CurrentUser;
import com.greencollect.service.BookingService;
import com.greencollect.service.CollectionService;
import com.greencollect.service.LiveService;
import com.greencollect.service.StatusService;

import jakarta.validation.Valid;

@RestController
@RequestMapping("/api/collections")
public class CollectionController {

    private final BookingService bookings;
    private final CollectionService collections;
    private final StatusService statuses;
    private final LiveService live;

    public CollectionController(BookingService bookings, CollectionService collections, StatusService statuses, LiveService live) {
        this.bookings = bookings;
        this.collections = collections;
        this.statuses = statuses;
        this.live = live;
    }

    /** 201 for a new request, 200 if this phone already sent the same one (same clientKey). */
    @PostMapping
    public ResponseEntity<BookedResponse> book(@AuthenticationPrincipal Jwt jwt, @Valid @RequestBody BookRequest request) {
        return bookings.alreadySent(CurrentUser.idOf(jwt), request.clientKey()).map(ResponseEntity::ok)
                .orElseGet(() -> ResponseEntity.status(HttpStatus.CREATED).body(bookings.book(CurrentUser.idOf(jwt), request)));
    }

    /** Newest first, optional ?status=REQUESTED. What is listed depends on who asks (see CollectionService). */
    @GetMapping
    public List<CollectionResponse> list(@AuthenticationPrincipal Jwt jwt, @RequestParam(required = false) CollectionStatus status) {
        return collections.list(CurrentUser.idOf(jwt), status);
    }

    @GetMapping("/summary")
    public SummaryResponse summary(@AuthenticationPrincipal Jwt jwt) {
        return collections.summary(CurrentUser.idOf(jwt));
    }

    @GetMapping("/{id}")
    public DetailsResponse details(@AuthenticationPrincipal Jwt jwt, @PathVariable Long id) {
        return collections.details(CurrentUser.idOf(jwt), id);
    }

    @GetMapping("/by-reference/{reference}")
    public DetailsResponse byReference(@PathVariable String reference) {
        return collections.byReference(reference);
    }

    /** Where the collector is, on the day of the pickup. Only for the person who booked. */
    @GetMapping("/{id}/live")
    public LiveResponse live(@AuthenticationPrincipal Jwt jwt, @PathVariable Long id) {
        return live.forRequester(CurrentUser.idOf(jwt), id);
    }

    @GetMapping("/by-reference/{reference}/live")
    public LiveResponse liveByReference(@PathVariable String reference) {
        return live.forGuest(reference);
    }

    /** SCHEDULED and COLLECTED: a collector. CANCELLED: the resident, the collector, the manager, or a guest with the reference. */
    @PatchMapping("/{id}/status")
    public DetailsResponse move(@AuthenticationPrincipal Jwt jwt, @PathVariable Long id, @Valid @RequestBody UpdateStatusRequest request) {
        return statuses.move(CurrentUser.idOf(jwt), id, request);
    }

    /** Weighs every material and marks the pickup collected. */
    @PostMapping("/{id}/weigh-in")
    public DetailsResponse weighIn(@AuthenticationPrincipal Jwt jwt, @PathVariable Long id, @Valid @RequestBody WeighInRequest request) {
        return statuses.weighIn(CurrentUser.idOf(jwt), id, request);
    }

    @PostMapping("/{id}/missed")
    public DetailsResponse missed(@AuthenticationPrincipal Jwt jwt, @PathVariable Long id, @Valid @RequestBody MissedRequest request) {
        return statuses.missed(CurrentUser.idOf(jwt), id, request);
    }
}
