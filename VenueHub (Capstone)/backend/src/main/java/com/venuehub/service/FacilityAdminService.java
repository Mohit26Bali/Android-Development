package com.venuehub.service;

import java.time.Instant;
import java.time.LocalDate;
import java.util.List;

import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import com.venuehub.config.BookingProperties;
import com.venuehub.dto.request.FacilityRequest;
import com.venuehub.dto.response.FacilityResponse;
import com.venuehub.entity.Facility;
import com.venuehub.repository.FacilityRepository;
import com.venuehub.repository.ReservationRepository;

/** Administrators make, change and switch off facilities. */
@Service
public class FacilityAdminService {

    private final FacilityRepository facilities;
    private final ReservationRepository reservations;
    private final SlotGenerator slotGenerator;
    private final BookingProperties rules;

    public FacilityAdminService(FacilityRepository facilities, ReservationRepository reservations,
                                SlotGenerator slotGenerator, BookingProperties rules) {
        this.facilities = facilities;
        this.reservations = reservations;
        this.slotGenerator = slotGenerator;
        this.rules = rules;
    }

    /** Every facility, also the switched-off ones. */
    @Transactional(readOnly = true)
    public List<FacilityResponse> listAll() {
        return facilities.findAllByOrderByName().stream().map(FacilityResponse::from).toList();
    }

    @Transactional
    public FacilityResponse create(FacilityRequest request) {
        checkHours(request);
        Facility facility = facilities.save(new Facility(request.name().trim(), request.type(), request.description().trim(),
                request.location().trim(), request.capacity(), request.rules().trim(), request.openingTime(), request.closingTime(),
                request.maxHours() == null ? 1 : request.maxHours(),
                request.pricePerHourPaise() == null ? 0 : request.pricePerHourPaise()));
        makeSlots(facility);
        return FacilityResponse.from(facility);
    }

    /**
     * Changes a facility. It cannot be switched off while members hold upcoming bookings there.
     * Slots outside new opening hours stop being offered (availability checks the hours).
     */
    @Transactional
    public FacilityResponse update(Long id, FacilityRequest request) {
        checkHours(request);
        Facility facility = facilities.findByIdForUpdate(id)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Facility not found"));
        if (Boolean.FALSE.equals(request.active()) && facility.isActive()
                && reservations.countUpcomingConfirmed(id, Instant.now()) > 0) {
            throw new ResponseStatusException(HttpStatus.CONFLICT,
                    "This facility has upcoming bookings. Cancel them before switching it off.");
        }
        facility.update(request.name().trim(), request.type(), request.description().trim(), request.location().trim(),
                request.capacity(), request.rules().trim(), request.openingTime(), request.closingTime(),
                request.maxHours() == null ? facility.getMaxHours() : request.maxHours(),
                request.pricePerHourPaise() == null ? facility.getPricePerHourPaise() : request.pricePerHourPaise());
        if (request.active() != null) facility.setActive(request.active());
        if (facility.isActive()) makeSlots(facility);
        return FacilityResponse.from(facility);
    }

    private void makeSlots(Facility facility) {
        LocalDate today = LocalDate.now(rules.zone());
        for (int day = 0; day < rules.slotDaysAhead(); day++) slotGenerator.generate(facility, today.plusDays(day));
    }

    private void checkHours(FacilityRequest request) {
        if (!request.closingTime().isAfter(request.openingTime())) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Closing time must be after opening time");
        }
        if (request.openingTime().plusMinutes(rules.slotMinutes()).isAfter(request.closingTime())) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST,
                    "Opening hours must fit at least one " + rules.slotMinutes() + "-minute slot");
        }
    }
}
