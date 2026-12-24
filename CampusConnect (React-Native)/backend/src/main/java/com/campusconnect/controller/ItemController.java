package com.campusconnect.controller;

import java.io.IOException;
import java.io.InputStream;
import java.time.LocalDate;
import java.util.List;

import org.springframework.http.CacheControl;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.server.ResponseStatusException;

import jakarta.validation.Valid;

import com.campusconnect.dto.request.ReportRequest;
import com.campusconnect.dto.response.ItemDetailsResponse;
import com.campusconnect.dto.response.ItemResponse;
import com.campusconnect.dto.response.MatchResponse;
import com.campusconnect.dto.response.ReportedResponse;
import com.campusconnect.entity.ItemCategory;
import com.campusconnect.entity.ItemStatus;
import com.campusconnect.entity.ReportType;
import com.campusconnect.security.CurrentUser;
import com.campusconnect.service.ItemService;
import com.campusconnect.service.MatchService;
import com.campusconnect.service.PhotoService;

@RestController
@RequestMapping("/api/items")
public class ItemController {

    private final ItemService items;
    private final MatchService matches;
    private final PhotoService photos;

    public ItemController(ItemService items, MatchService matches, PhotoService photos) {
        this.items = items;
        this.matches = matches;
        this.photos = photos;
    }

    /** Newest first. Every filter is optional: ?type=FOUND&category=KEYS&status=OPEN&locationId=1&search=blue */
    @GetMapping
    public List<ItemResponse> list(@RequestParam(required = false) ReportType type, @RequestParam(required = false) ItemCategory category,
                                   @RequestParam(required = false) ItemStatus status, @RequestParam(required = false) Long locationId,
                                   @RequestParam(required = false) String search) {
        return items.list(type, category, status, locationId, search);
    }

    @GetMapping("/mine")
    public List<ItemResponse> mine(@AuthenticationPrincipal Jwt jwt) {
        return items.mine(CurrentUser.idOf(jwt));
    }

    /** Possible matches for a report that is still being written. */
    @GetMapping("/matches")
    public List<MatchResponse> matches(@RequestParam ReportType type, @RequestParam ItemCategory category, @RequestParam Long locationId,
                                       @RequestParam LocalDate eventDate, @RequestParam(required = false) String itemName,
                                       @RequestParam(required = false) String description) {
        return matches.forDraft(type, category, locationId, eventDate, itemName, description);
    }

    @GetMapping("/{id}")
    public ItemDetailsResponse details(@AuthenticationPrincipal Jwt jwt, @PathVariable Long id) {
        return items.details(CurrentUser.idOf(jwt), id);
    }

    @GetMapping("/by-reference/{reference}")
    public ItemDetailsResponse byReference(@PathVariable String reference) {
        return items.byReference(reference);
    }

    /** 201 for a new post, 200 if this phone already sent the same one (same clientKey). */
    @PostMapping
    public ResponseEntity<ReportedResponse> report(@AuthenticationPrincipal Jwt jwt, @Valid @RequestBody ReportRequest request) {
        return items.alreadySent(CurrentUser.idOf(jwt), request.clientKey()).map(ResponseEntity::ok)
                .orElseGet(() -> ResponseEntity.status(HttpStatus.CREATED).body(items.report(CurrentUser.idOf(jwt), request)));
    }

    /** The person who posted it (a guest with ?reference=), or the desk. */
    @PostMapping("/{id}/close")
    public ItemDetailsResponse close(@AuthenticationPrincipal Jwt jwt, @PathVariable Long id, @RequestParam(required = false) String reference) {
        return items.close(CurrentUser.idOf(jwt), id, reference);
    }

    /** The body is the picture itself (JPEG or PNG). Sending another one replaces it. */
    @PutMapping(value = "/{id}/photo", consumes = {MediaType.IMAGE_JPEG_VALUE, MediaType.IMAGE_PNG_VALUE})
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void addPhoto(@AuthenticationPrincipal Jwt jwt, @PathVariable Long id, @RequestParam(required = false) String reference,
                         InputStream body) throws IOException {
        byte[] upload = body.readNBytes(PhotoService.MAX_BYTES + 1);
        if (upload.length > PhotoService.MAX_BYTES) {
            throw new ResponseStatusException(HttpStatus.CONTENT_TOO_LARGE, "This photo is too large. Use at most 6 MB.");
        }
        photos.save(CurrentUser.idOf(jwt), id, reference, upload);
    }

    /** Only the desk. */
    @GetMapping(value = "/{id}/photo", produces = MediaType.IMAGE_JPEG_VALUE)
    public ResponseEntity<byte[]> photo(@PathVariable Long id) {
        return ResponseEntity.ok().cacheControl(CacheControl.noStore()).body(photos.read(id));
    }
}
