package com.venuehub.controller;

import java.time.Duration;
import java.time.LocalDate;
import java.util.List;

import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.http.CacheControl;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import com.venuehub.security.CurrentUser;
import com.venuehub.dto.response.FacilityResponse;
import com.venuehub.dto.response.PurposeResponse;
import com.venuehub.dto.response.SlotResponse;
import com.venuehub.service.FacilityPhotoService;
import com.venuehub.service.FacilityService;
import com.venuehub.service.PurposeService;

@RestController
@RequestMapping("/api/v1/facilities")
public class FacilityController {

    private final FacilityService facilities;
    private final FacilityPhotoService photos;
    private final PurposeService purposes;

    public FacilityController(FacilityService facilities, FacilityPhotoService photos, PurposeService purposes) {
        this.purposes = purposes;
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
}
