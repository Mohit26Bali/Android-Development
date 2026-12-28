package com.venuehub.service;

import java.util.List;

import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import com.venuehub.dto.request.PurposeRequest;
import com.venuehub.dto.response.PurposeResponse;
import com.venuehub.entity.BookingPurpose;
import com.venuehub.entity.Facility;
import com.venuehub.exception.FieldProblemException;
import com.venuehub.repository.BookingPurposeRepository;
import com.venuehub.repository.FacilityRepository;

/**
 * Booking purposes: the list a member chooses from, the administrator's tools, and the check that a chosen purpose
 * is allowed at a facility.
 *
 * Linked to: FacilityController (purposes of one facility), AdminController (manage them), ReservationService
 * (requireUsable before booking). The purpose's hour limit is applied by SlotRunService.requireAllowed.
 */
@Service
public class PurposeService {

    private final BookingPurposeRepository purposes;
    private final FacilityRepository facilities;

    public PurposeService(BookingPurposeRepository purposes, FacilityRepository facilities) {
        this.purposes = purposes;
        this.facilities = facilities;
    }

    /** The purposes a member can pick at this facility, each with the longest booking it allows THERE. */
    @Transactional(readOnly = true)
    public List<PurposeResponse> forFacility(Long facilityId) {
        Facility facility = facilities.findById(facilityId).filter(Facility::isActive)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Facility not found"));
        return purposes.findByActiveTrueOrderByName().stream()
                .filter(p -> p.appliesTo(facility))
                .map(p -> PurposeResponse.from(p, p.effectiveMaxHours(facility)))
                .toList();
    }

    /**
     * The chosen purpose, or null when none was given (the facility's own limit then applies). A purpose that
     * does not exist, is switched off, or does not belong at this facility is a problem with the purpose field.
     */
    @Transactional(readOnly = true)
    public BookingPurpose requireUsable(Facility facility, Long purposeId) {
        if (purposeId == null) return null;
        return purposes.findById(purposeId)
                .filter(p -> p.isActive() && p.appliesTo(facility))
                .orElseThrow(() -> new FieldProblemException(HttpStatus.BAD_REQUEST, "purposeId",
                        "Choose what the booking is for from the list for this facility"));
    }

    // ---- administrators

    @Transactional(readOnly = true)
    public List<PurposeResponse> listAll() {
        return purposes.findAllByOrderByName().stream().map(p -> PurposeResponse.from(p, p.getMaxHours())).toList();
    }

    @Transactional
    public PurposeResponse create(PurposeRequest request) {
        String name = request.name().trim();
        if (purposes.existsByNameIgnoreCase(name)) {
            throw new FieldProblemException(HttpStatus.CONFLICT, "name", "A purpose with this name already exists");
        }
        BookingPurpose saved = purposes.save(new BookingPurpose(name, request.facilityType(), request.maxHours()));
        return PurposeResponse.from(saved, saved.getMaxHours());
    }

    @Transactional
    public PurposeResponse update(Long id, PurposeRequest request) {
        BookingPurpose purpose = purposes.findById(id)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Purpose not found"));
        String name = request.name().trim();
        if (purposes.existsByNameIgnoreCaseAndIdNot(name, id)) {
            throw new FieldProblemException(HttpStatus.CONFLICT, "name", "A purpose with this name already exists");
        }
        purpose.update(name, request.facilityType(), request.maxHours());
        if (request.active() != null) purpose.setActive(request.active());
        return PurposeResponse.from(purpose, purpose.getMaxHours());
    }
}
