package com.foodrescue.controller;

import java.util.List;

import java.util.concurrent.TimeUnit;

import org.springframework.http.CacheControl;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.multipart.MultipartFile;
import org.springframework.web.bind.annotation.RequestPart;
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

import com.foodrescue.dto.request.CreateDonationRequest;
import com.foodrescue.dto.request.ReserveRequest;
import com.foodrescue.dto.request.UpdateDonationRequest;
import com.foodrescue.dto.response.DonationResponse;
import com.foodrescue.dto.response.ReservationResponse;
import com.foodrescue.entity.DonationCategory;
import com.foodrescue.security.CurrentUser;
import com.foodrescue.service.DonationService;
import com.foodrescue.service.PhotoService;
import com.foodrescue.service.ReservationService;

import jakarta.validation.Valid;

@RestController
@RequestMapping("/api/donations")
public class DonationController {

    private final DonationService donations;
    private final ReservationService reservations;
    private final PhotoService photos;

    public DonationController(DonationService donations, ReservationService reservations, PhotoService photos) {
        this.donations = donations;
        this.reservations = reservations;
        this.photos = photos;
    }

    /** Available donations, optional ?category=BAKERY. */
    @GetMapping
    public List<DonationResponse> list(@RequestParam(required = false) DonationCategory category) {
        return donations.listAvailable(category);
    }

    /** The donor's own donations with their status (AVAILABLE, RESERVED, COMPLETED). */
    @GetMapping("/mine")
    public List<DonationResponse> mine(@AuthenticationPrincipal Jwt jwt) {
        return donations.listMine(CurrentUser.from(jwt).id());
    }

    /** Operator only: reserved donations that still need to be completed. */
    @GetMapping("/reserved")
    public List<DonationResponse> reserved() {
        return donations.listReserved();
    }

    @GetMapping("/{id}")
    public DonationResponse get(@PathVariable Long id) {
        return donations.get(id);
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public DonationResponse create(@AuthenticationPrincipal Jwt jwt,
                                   @Valid @RequestBody CreateDonationRequest request) {
        return donations.create(CurrentUser.from(jwt), request);
    }

    /** The donor corrects a donation that is still available (not the category). */
    @PutMapping("/{id}")
    public DonationResponse update(@PathVariable Long id, @AuthenticationPrincipal Jwt jwt,
                                   @Valid @RequestBody UpdateDonationRequest request) {
        return donations.update(id, CurrentUser.from(jwt), request);
    }

    /** The donor takes the donation back (only while nobody has reserved it). */
    @PatchMapping("/{id}/withdraw")
    public DonationResponse withdraw(@PathVariable Long id, @AuthenticationPrincipal Jwt jwt) {
        return donations.withdraw(id, CurrentUser.from(jwt));
    }

    /** The donor adds a photo of the food (form field "photo"). Returns the updated donation. */
    @PostMapping(value = "/{id}/photo", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    public DonationResponse addPhoto(@PathVariable Long id, @AuthenticationPrincipal Jwt jwt,
                                     @RequestPart("photo") MultipartFile photo) {
        photos.store(id, CurrentUser.from(jwt), photo);
        return donations.get(id);
    }

    /** The same, as the raw picture bytes (Content-Type image/jpeg, image/png or image/webp). Used by the phone app. */
    @PostMapping(value = "/{id}/photo", consumes = { "image/jpeg", "image/png", "image/webp" })
    public DonationResponse addPhotoBytes(@PathVariable Long id, @AuthenticationPrincipal Jwt jwt,
                                          @RequestBody byte[] photo) {
        photos.store(id, CurrentUser.from(jwt), photo);
        return donations.get(id);
    }

    /** The picture itself. Public, so image views can load it without the login token. */
    @GetMapping("/{id}/photo")
    public ResponseEntity<byte[]> photo(@PathVariable Long id) {
        PhotoService.Stored photo = photos.load(id);
        return ResponseEntity.ok()
                .contentType(MediaType.parseMediaType(photo.contentType()))
                .cacheControl(CacheControl.maxAge(1, TimeUnit.DAYS))
                .body(photo.data());
    }

    /** Reserve for the logged-in organisation. 409 if someone else got it first. */
    @PostMapping("/{id}/reserve")
    @ResponseStatus(HttpStatus.CREATED)
    public ReservationResponse reserve(@PathVariable Long id, @AuthenticationPrincipal Jwt jwt,
                                       @Valid @RequestBody(required = false) ReserveRequest request) {
        return reservations.reserve(id, CurrentUser.from(jwt).organisationId(), request);
    }

    /** Operator marks a reserved donation as picked up. */
    @PatchMapping("/{id}/complete")
    public DonationResponse complete(@PathVariable Long id) {
        return donations.complete(id);
    }
}
