package com.venuehub.controller;

import java.time.Duration;
import java.time.LocalDate;
import java.util.List;

import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.http.CacheControl;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

import com.venuehub.security.CurrentUser;
import com.venuehub.dto.request.ReviewRequest;
import com.venuehub.dto.response.RatingResponse;
import com.venuehub.dto.response.ReviewResponse;
import com.venuehub.dto.response.ReviewsResponse;
import com.venuehub.service.ReviewService;
import jakarta.validation.Valid;
import com.venuehub.dto.response.FacilityResponse;
import com.venuehub.dto.response.GalleryPhotoResponse;
import com.venuehub.dto.response.PurposeResponse;
import com.venuehub.dto.response.SlotResponse;
import com.venuehub.service.FacilityPhotoService;
import com.venuehub.service.FacilityService;
import com.venuehub.service.GalleryService;
import com.venuehub.service.PurposeService;

@RestController
@RequestMapping("/api/v1/facilities")
public class FacilityController {

    private final FacilityService facilities;
    private final FacilityPhotoService photos;
    private final PurposeService purposes;
    private final ReviewService reviews;
    private final GalleryService gallery;

    public FacilityController(FacilityService facilities, FacilityPhotoService photos, PurposeService purposes, ReviewService reviews, GalleryService gallery) {
        this.gallery = gallery;
        this.purposes = purposes;
        this.reviews = reviews;
        this.facilities = facilities;
        this.photos = photos;
    }

    @GetMapping
    public List<FacilityResponse> list() {
        return facilities.list();
    }

    @GetMapping("/{id}")
    public FacilityResponse get(@PathVariable Long id) {
        return facilities.get(id);
    }

    /** Public: the app's image views cannot send the login token. */
    @GetMapping("/{id}/photo")
    public ResponseEntity<byte[]> photo(@PathVariable Long id) {
        FacilityPhotoService.Stored photo = photos.load(id);
        return ResponseEntity.ok()
                .contentType(MediaType.parseMediaType(photo.contentType()))
                .cacheControl(CacheControl.maxAge(Duration.ofMinutes(5)))
                .body(photo.data());
    }

    /** The main photo and the extra pictures, in order, for the swipeable gallery. */
    @GetMapping("/{id}/gallery")
    public List<GalleryPhotoResponse> gallery(@PathVariable Long id) {
        return gallery.list(id);
    }

    /** Public, like the main photo: the app's image views cannot send the login token. */
    @GetMapping("/{id}/gallery/{photoId}")
    public ResponseEntity<byte[]> galleryPhoto(@PathVariable Long id, @PathVariable Long photoId) {
        GalleryService.Stored photo = gallery.load(id, photoId);
        return ResponseEntity.ok().contentType(MediaType.parseMediaType(photo.contentType()))
                .cacheControl(CacheControl.maxAge(Duration.ofMinutes(5))).body(photo.data());
    }

    /** What a booking here can be for, each with the longest booking it allows at this facility. */
    @GetMapping("/{id}/purposes")
    public List<PurposeResponse> purposes(@PathVariable Long id) {
        return purposes.forFacility(id);
    }

    @GetMapping("/{id}/availability")
    public List<SlotResponse> availability(@AuthenticationPrincipal Jwt jwt, @PathVariable Long id,
            @RequestParam @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate date,
            @RequestParam(required = false) Long forReservation) {
        return facilities.availability(id, date, forReservation, CurrentUser.from(jwt).id());
    }

    /** The stars for every facility card, in one call. Facilities with no reviews are simply absent. */
    @GetMapping("/ratings")
    public List<RatingResponse> ratings() {
        return reviews.ratings();
    }

    @GetMapping("/{id}/reviews")
    public ReviewsResponse reviews(@AuthenticationPrincipal Jwt jwt, @PathVariable Long id) {
        return reviews.list(id, CurrentUser.from(jwt).id(), isMember(jwt));
    }

    /** Writes the member's review, or replaces the one they wrote before. */
    @PutMapping("/{id}/reviews")
    public ReviewResponse writeReview(@AuthenticationPrincipal Jwt jwt, @PathVariable Long id, @Valid @RequestBody ReviewRequest request) {
        return reviews.write(id, CurrentUser.from(jwt).id(), request);
    }

    @DeleteMapping("/{id}/reviews")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void deleteReview(@AuthenticationPrincipal Jwt jwt, @PathVariable Long id) {
        reviews.deleteMine(id, CurrentUser.from(jwt).id());
    }

    private static boolean isMember(Jwt jwt) {
        return "MEMBER".equals(jwt.getClaimAsString("role"));
    }
}
