package com.venuehub.controller;

import java.time.LocalDate;
import java.util.List;
import java.util.Map;

import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.web.bind.annotation.DeleteMapping;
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

import com.venuehub.dto.request.BlockRequest;
import com.venuehub.dto.request.CreateSlotsRequest;
import com.venuehub.dto.request.FacilityRequest;
import com.venuehub.dto.request.PurposeRequest;
import com.venuehub.dto.response.AdminSlotResponse;
import com.venuehub.dto.response.BlockResponse;
import com.venuehub.dto.response.FacilityResponse;
import com.venuehub.dto.response.PageResponse;
import com.venuehub.dto.response.PurposeResponse;
import com.venuehub.dto.response.ReservationResponse;
import com.venuehub.entity.ReservationStatus;
import com.venuehub.security.CurrentUser;
import com.venuehub.service.AdminService;
import com.venuehub.service.AdminSlotService;
import com.venuehub.service.FacilityAdminService;
import com.venuehub.service.FacilityPhotoService;
import com.venuehub.service.FacilityService;
import com.venuehub.service.PurposeService;
import com.venuehub.service.ReservationService;

import jakarta.validation.Valid;

/** Administrators only (see SecurityConfig). */
@RestController
@RequestMapping("/api/v1/admin")
public class AdminController {

    private final AdminService admin;
    private final FacilityAdminService facilityAdmin;
    private final FacilityPhotoService photos;
    private final FacilityService facilities;
    private final ReservationService reservations;
    private final PurposeService purposes;
    private final AdminSlotService adminSlots;

    public AdminController(AdminService admin, FacilityAdminService facilityAdmin, FacilityPhotoService photos,
                           FacilityService facilities, ReservationService reservations, PurposeService purposes,
                           AdminSlotService adminSlots) {
        this.adminSlots = adminSlots;
        this.purposes = purposes;
        this.admin = admin;
        this.facilityAdmin = facilityAdmin;
        this.photos = photos;
        this.facilities = facilities;
        this.reservations = reservations;
    }

    // ---- facilities
    @GetMapping("/facilities")
    public List<FacilityResponse> allFacilities() {
        return facilityAdmin.listAll();
    }

    @PostMapping("/facilities")
    @ResponseStatus(HttpStatus.CREATED)
    public FacilityResponse createFacility(@Valid @RequestBody FacilityRequest request) {
        return facilityAdmin.create(request);
    }

    @PutMapping("/facilities/{id}")
    public FacilityResponse updateFacility(@PathVariable Long id, @Valid @RequestBody FacilityRequest request) {
        return facilityAdmin.update(id, request);
    }

    /** The photo is sent as the raw picture with Content-Type image/jpeg, image/png or image/webp. */
    @PostMapping(value = "/facilities/{id}/photo", consumes = { "image/jpeg", "image/png", "image/webp" })
    public FacilityResponse addPhoto(@PathVariable Long id, @RequestBody byte[] photo) {
        photos.store(id, photo);
        return facilityAdmin.listAll().stream().filter(f -> f.id().equals(id)).findFirst().orElseThrow();
    }

    // ---- booking purposes (what a booking is for, and the longest booking for each)
    @GetMapping("/purposes")
    public List<PurposeResponse> allPurposes() {
        return purposes.listAll();
    }

    @PostMapping("/purposes")
    @ResponseStatus(HttpStatus.CREATED)
    public PurposeResponse createPurpose(@Valid @RequestBody PurposeRequest request) {
        return purposes.create(request);
    }

    @PutMapping("/purposes/{id}")
    public PurposeResponse updatePurpose(@PathVariable Long id, @Valid @RequestBody PurposeRequest request) {
        return purposes.update(id, request);
    }

    /** Every hour of a facility on one day, with who holds it or why it is blocked or closed. */
    @GetMapping("/facilities/{id}/slots")
    public List<AdminSlotResponse> slotsOfDay(@PathVariable Long id,
            @RequestParam @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate date) {
        return adminSlots.day(id, date);
    }

    // ---- blocks and slots
    @PostMapping("/facility-blocks")
    @ResponseStatus(HttpStatus.CREATED)
    public BlockResponse block(@AuthenticationPrincipal Jwt jwt, @Valid @RequestBody BlockRequest request) {
        return admin.block(request, CurrentUser.from(jwt).id());
    }

    @GetMapping("/facility-blocks")
    public List<BlockResponse> blocks(@RequestParam Long facilityId) {
        return admin.blocks(facilityId);
    }

    @DeleteMapping("/facility-blocks/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void removeBlock(@PathVariable Long id) {
        admin.removeBlock(id);
    }

    @PostMapping("/slots")
    @ResponseStatus(HttpStatus.CREATED)
    public Map<String, Integer> createSlots(@Valid @RequestBody CreateSlotsRequest request) {
        return Map.of("created", admin.createSlots(request));
    }

    // ---- reservations
    @GetMapping("/reservations")
    public PageResponse<ReservationResponse> reservations(
            @RequestParam(required = false) ReservationStatus status,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate date,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "20") int size) {
        return admin.reservations(status, date, page, size);
    }

    @PatchMapping("/reservations/{id}/cancel")
    public ReservationResponse cancel(@PathVariable Long id) {
        return reservations.cancelByAdmin(id);
    }
}
