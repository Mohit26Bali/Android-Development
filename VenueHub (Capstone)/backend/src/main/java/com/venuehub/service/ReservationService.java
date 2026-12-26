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
import com.venuehub.dto.request.RescheduleRequest;
import com.venuehub.dto.request.ReserveRequest;
import com.venuehub.dto.request.UpdateReservationRequest;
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
        checkCapacity(facility, attendees);
        requireBookable(facility, slot);
        long upcoming = reservations.countByMemberIdAndStatusAndSlotStartAtAfter(memberId, ReservationStatus.CONFIRMED, Instant.now());
        if (upcoming >= rules.maxActiveBookings()) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "You already have " + rules.maxActiveBookings()
                    + " upcoming bookings. Cancel one to book another.");
        }

        AppUser member = users.findById(memberId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Account not found"));
        try {
            Reservation saved = reservations.saveAndFlush(new Reservation(slot, member, attendees, cleanNote(request.note())));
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
     * Changes how many people are coming and the note. The slot stays. Possible until the slot starts,
     * and never above the facility's capacity.
     */
    @Transactional
    public ReservationResponse update(Long reservationId, Long memberId, UpdateReservationRequest request) {
        Reservation r = ownedAndLocked(reservationId, memberId);
        requireConfirmed(r);
        if (!r.getSlot().getStartAt().isAfter(Instant.now())) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "This booking has already started, so it can no longer be changed.");
        }
        int attendees = request.attendees() == null ? r.getAttendees() : request.attendees();
        checkCapacity(r.getFacility(), attendees);
        String note = request.note() == null ? r.getNote() : cleanNote(request.note());
        r.updateDetails(attendees, note);
        return toResponse(r, false);
    }

    /**
     * Moves the member's booking to another slot at the same facility, in one locked step: the new slot is
     * checked exactly like a new booking, and the old slot is freed only if the move succeeds.
     * Allowed until the cancellation cutoff, like cancelling. To book somewhere else, cancel and book again.
     */
    @Transactional
    public ReservationResponse reschedule(Long reservationId, Long memberId, RescheduleRequest request) {
        Reservation r = ownedAndLocked(reservationId, memberId);
        requireConfirmed(r);
        if (!Instant.now().isBefore(cancelBy(r))) {
            throw new ResponseStatusException(HttpStatus.CONFLICT,
                    "Changing a booking closed " + rules.cancellationCutoffHours() + " hours before the slot.");
        }
        FacilitySlot target = slots.findById(request.newSlotId())
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Slot not found"));
        if (target.getId().equals(r.getSlot().getId())) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "That is your current slot. Pick a different time.");
        }
        if (!target.getFacility().getId().equals(r.getFacility().getId())) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST,
                    "Choose a time at the same facility. To book somewhere else, cancel and book again.");
        }
        requireBookable(r.getFacility(), target);

        FacilitySlot old = r.getSlot();
        r.moveTo(target);
        try {
            reservations.saveAndFlush(r);
        } catch (DataIntegrityViolationException e) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, TAKEN);
        }
        events.publishEvent(new UserNotice(memberId, "Booking moved",
                r.getFacility().getName() + " moved from " + when(old) + " to " + when(target) + "."));
        return toResponse(r, false);
    }

    /**
     * Cancels the member's own reservation, until the cutoff before the slot starts.
     * Cancelling twice gives the same answer. Someone else's reservation looks like it does not exist.
     */
    @Transactional
    public ReservationResponse cancel(Long reservationId, Long memberId) {
        Reservation found = ownedAndLocked(reservationId, memberId);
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

    // ---- shared checks

    /** The slot must be usable right now: facility open, not started, not blocked, not already taken. */
    private void requireBookable(Facility facility, FacilitySlot slot) {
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
        if (reservations.existsBySlotIdAndStatus(slot.getId(), ReservationStatus.CONFIRMED)) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, TAKEN);
        }
    }

    private void checkCapacity(Facility facility, int attendees) {
        if (attendees > facility.getCapacity()) {
            throw new FieldProblemException(HttpStatus.BAD_REQUEST, "attendees",
                    "This facility holds at most " + facility.getCapacity() + " people");
        }
    }

    private void requireConfirmed(Reservation r) {
        if (r.getStatus() == ReservationStatus.CANCELLED) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "This booking was cancelled, so it can no longer be changed.");
        }
    }

    /** The member's own reservation (anyone else's is "not found"), with the facility locked and the row read again. */
    private Reservation ownedAndLocked(Long reservationId, Long memberId) {
        Reservation found = reservations.findById(reservationId)
                .filter(r -> r.getMember().getId().equals(memberId))
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Reservation not found"));
        lockAndRefresh(found);
        return found;
    }

    // Same lock as booking and blocking, then read the reservation again now that we hold it
    private void lockAndRefresh(Reservation r) {
        facilities.findByIdForUpdate(r.getFacility().getId());
        entityManager.refresh(r);
    }

    private static String cleanNote(String note) {
        return note == null || note.isBlank() ? null : note.trim();
    }

    /** The last moment a member can still cancel or move a booking. */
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
