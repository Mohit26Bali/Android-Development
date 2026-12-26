package com.venuehub.service;

import java.time.Instant;
import java.time.format.DateTimeFormatter;
import java.time.temporal.ChronoUnit;
import java.util.List;
import java.util.Locale;

import org.springframework.context.ApplicationEventPublisher;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import com.venuehub.config.BookingProperties;
import com.venuehub.dto.request.ReserveRequest;
import com.venuehub.dto.response.ReservationResponse;
import com.venuehub.entity.AppUser;
import com.venuehub.entity.Facility;
import com.venuehub.entity.FacilitySlot;
import com.venuehub.entity.Reservation;
import com.venuehub.entity.ReservationStatus;
import com.venuehub.exception.FieldProblemException;
import com.venuehub.repository.AppUserRepository;
import com.venuehub.repository.FacilityBlockRepository;
import com.venuehub.repository.FacilityRepository;
import com.venuehub.repository.FacilitySlotRepository;
import com.venuehub.repository.ReservationRepository;

import jakarta.persistence.EntityManager;

@Service
public class ReservationService {

    private static final String TAKEN = "That slot was just taken. Pick another time.";

    private final ReservationRepository reservations;
    private final FacilitySlotRepository slots;
    private final FacilityRepository facilities;
    private final FacilityBlockRepository blocks;
    private final AppUserRepository users;
    private final BookingProperties rules;
    private final EntityManager entityManager;
    private final ApplicationEventPublisher events;

    public ReservationService(ReservationRepository reservations, FacilitySlotRepository slots,
                              FacilityRepository facilities, FacilityBlockRepository blocks,
                              AppUserRepository users, BookingProperties rules, EntityManager entityManager,
                              ApplicationEventPublisher events) {
        this.reservations = reservations;
        this.slots = slots;
        this.facilities = facilities;
        this.blocks = blocks;
        this.users = users;
        this.rules = rules;
        this.entityManager = entityManager;
        this.events = events;
    }

    /**
     * Books a slot for the member. The facility row is locked first, so two requests for the same
     * facility run one after the other: the second one finds the slot taken and gets 409.
     * The unique active_slot_id column is the backstop if anything ever slips past the check.
     */
    @Transactional
    public ReservationResponse reserve(ReserveRequest request, Long memberId) {
        FacilitySlot slot = slots.findById(request.slotId())
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Slot not found"));
        Facility facility = facilities.findByIdForUpdate(slot.getFacility().getId())
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Facility not found"));

        int attendees = request.attendees() == null ? 1 : request.attendees();
        if (attendees > facility.getCapacity()) {
            throw new FieldProblemException(HttpStatus.BAD_REQUEST, "attendees",
                    "This facility holds at most " + facility.getCapacity() + " people");
        }
        if (!facility.isActive() || !slot.isActive()
                || !facility.isOpenFor(slot.getStartAt(), rules.slotMinutes(), rules.zone())) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "This facility is not open for booking at that time.");
        }
        if (!slot.getStartAt().isAfter(Instant.now())) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "That slot has already started. Pick a later time.");
        }
        if (!blocks.findOverlapping(facility.getId(), slot.getStartAt(), slot.getEndAt()).isEmpty()) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "That slot is not available. Pick another time.");
        }
        if (reservations.existsBySlotIdAndStatus(request.slotId(), ReservationStatus.CONFIRMED)) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, TAKEN);
        }
        long upcoming = reservations.countByMemberIdAndStatusAndSlotStartAtAfter(memberId, ReservationStatus.CONFIRMED, Instant.now());
        if (upcoming >= rules.maxActiveBookings()) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "You already have " + rules.maxActiveBookings()
                    + " upcoming bookings. Cancel one to book another.");
        }

        AppUser member = users.findById(memberId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Account not found"));
        String note = request.note() == null || request.note().isBlank() ? null : request.note().trim();
        try {
            Reservation saved = reservations.saveAndFlush(new Reservation(slot, member, attendees, note));
            events.publishEvent(new UserNotice(memberId, "Booking confirmed",
                    facility.getName() + ", " + when(slot) + ". Your slot is held."));
            return toResponse(saved, false);
        } catch (DataIntegrityViolationException e) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, TAKEN);
        }
    }

    @Transactional(readOnly = true)
    public List<ReservationResponse> mine(Long memberId) {
        return reservations.findByMemberIdOrderBySlotStartAtDesc(memberId).stream()
                .map(r -> toResponse(r, false)).toList();
    }

    /**
     * Cancels the member's own reservation, until the cutoff before the slot starts.
     * Cancelling twice gives the same answer. Someone else's reservation looks like it does not exist.
     */
    @Transactional
    public ReservationResponse cancel(Long reservationId, Long memberId) {
        Reservation found = reservations.findById(reservationId)
                .filter(r -> r.getMember().getId().equals(memberId))
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Reservation not found"));
        lockAndRefresh(found);
        if (found.getStatus() == ReservationStatus.CANCELLED) {
            return toResponse(found, false);
        }
        if (!Instant.now().isBefore(cancelBy(found))) {
            throw new ResponseStatusException(HttpStatus.CONFLICT,
                    "Cancellation closed " + rules.cancellationCutoffHours() + " hours before the slot.");
        }
        found.cancel();
        events.publishEvent(new UserNotice(memberId, "Booking cancelled",
                found.getFacility().getName() + ", " + when(found.getSlot()) + " was cancelled. The slot is free again."));
        return toResponse(found, false);
    }

    /** An administrator cancels any reservation, at any time (for example when a facility closes). The member is told. */
    @Transactional
    public ReservationResponse cancelByAdmin(Long reservationId) {
        Reservation found = reservations.findById(reservationId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Reservation not found"));
        lockAndRefresh(found);
        if (found.getStatus() == ReservationStatus.CANCELLED) {
            return toResponse(found, true);
        }
        found.cancel();
        events.publishEvent(new UserNotice(found.getMember().getId(), "Booking cancelled by the administrator",
                found.getFacility().getName() + ", " + when(found.getSlot()) + " was cancelled by the administrator."));
        return toResponse(found, true);
    }

    // Same lock as booking and blocking, then read the reservation again now that we hold it
    private void lockAndRefresh(Reservation r) {
        facilities.findByIdForUpdate(r.getFacility().getId());
        entityManager.refresh(r);
    }

    /** The last moment a member can still cancel. */
    private Instant cancelBy(Reservation r) {
        return r.getSlot().getStartAt().minus(rules.cancellationCutoffHours(), ChronoUnit.HOURS);
    }

    private String when(FacilitySlot slot) {
        return DateTimeFormatter.ofPattern("EEE d MMM, HH:mm", Locale.ENGLISH).format(slot.getStartAt().atZone(rules.zone()));
    }

    ReservationResponse toResponse(Reservation r, boolean withMember) {
        Instant cancelBy = r.getStatus() == ReservationStatus.CONFIRMED ? cancelBy(r) : null;
        return ReservationResponse.from(r, cancelBy, withMember);
    }
}
