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
import com.venuehub.entity.BookingPurpose;
import com.venuehub.entity.Facility;
import com.venuehub.entity.FacilitySlot;
import com.venuehub.entity.Reservation;
import com.venuehub.entity.ReservationStatus;
import com.venuehub.exception.FieldProblemException;
import com.venuehub.payment.PaymentProperties;
import com.venuehub.repository.AppUserRepository;
import com.venuehub.repository.FacilityBlockRepository;
import com.venuehub.repository.FacilityRepository;
import com.venuehub.repository.FacilitySlotRepository;
import com.venuehub.repository.ReservationRepository;

import jakarta.persistence.EntityManager;
import jakarta.persistence.LockModeType;

@Service
public class ReservationService {

    // The statuses that HOLD slots (and count against the member's limits): confirmed, or waiting for payment
    private static final List<ReservationStatus> HOLDING = List.of(ReservationStatus.CONFIRMED, ReservationStatus.PENDING_PAYMENT);

    private static final String TAKEN = "That slot was just taken. Pick another time.";

    private final ReservationRepository reservations;
    private final FacilitySlotRepository slots;
    private final FacilityRepository facilities;
    private final FacilityBlockRepository blocks;
    private final AppUserRepository users;
    private final BookingProperties rules;
    private final EntityManager entityManager;
    private final ApplicationEventPublisher events;
    private final BookingLimitService limits;
    private final SlotRunService runs;
    private final PurposeService purposes;
    private final PaymentService payments;
    private final PaymentProperties paymentSettings;

    public ReservationService(ReservationRepository reservations, FacilitySlotRepository slots,
                              FacilityRepository facilities, FacilityBlockRepository blocks,
                              AppUserRepository users, BookingProperties rules, EntityManager entityManager,
                              ApplicationEventPublisher events, BookingLimitService limits, SlotRunService runs,
                              PurposeService purposes, PaymentService payments, PaymentProperties paymentSettings) {
        this.payments = payments;
        this.paymentSettings = paymentSettings;
        this.purposes = purposes;
        this.limits = limits;
        this.runs = runs;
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
     * Books one or more back-to-back hours for the member, starting at the given slot. The facility row is locked
     * first, so two requests for the same facility run one after the other: the second one finds a slot taken and
     * gets 409. Either every hour is booked or none is. The unique active_slot_id on each held hour is the backstop
     * if anything ever slips past the check.
     */
    @Transactional
    public ReservationResponse reserve(ReserveRequest request, Long memberId) {
        FacilitySlot first = slots.findById(request.slotId())
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Slot not found"));
        Facility facility = facilities.findByIdForUpdate(first.getFacility().getId())
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Facility not found"));

        int hours = request.hours() == null ? 1 : request.hours();
        BookingPurpose purpose = purposes.requireUsable(facility, request.purposeId());
        runs.requireAllowed(facility, hours, purpose);
        int attendees = request.attendees() == null ? 1 : request.attendees();
        checkCapacity(facility, attendees);
        List<FacilitySlot> run = runs.consecutive(facility, first, hours);
        for (FacilitySlot slot : run) requireBookable(facility, slot, null);

        long upcoming = reservations.countByMemberIdAndStatusInAndStartAtAfter(memberId, HOLDING, Instant.now());
        if (upcoming >= rules.maxActiveBookings()) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "You already have " + rules.maxActiveBookings()
                    + " upcoming bookings. Cancel one to book another.");
        }
        limits.check(memberId, first.getStartAt(), null); // weekly, monthly and yearly limits (one booking, however long)

        AppUser member = users.findById(memberId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Account not found"));
        try {
            // A priced booking holds its slots while the member pays; a free one (or payments switched off) is confirmed now.
            long amount = facility.getPricePerHourPaise() * hours;
            Instant payBy = paymentSettings.enabled() && amount > 0 ? Instant.now().plusSeconds(paymentSettings.holdSeconds()) : null;
            Reservation saved = reservations.saveAndFlush(
                    new Reservation(facility, member, run, attendees, cleanNote(request.note()), purpose, amount, payBy));
            if (payBy == null) {
                events.publishEvent(new UserNotice(memberId, "Booking confirmed",
                        facility.getName() + ", " + when(saved) + ". Your booking is held."));
            }
            return toResponse(saved, false);
        } catch (DataIntegrityViolationException e) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, TAKEN);
        }
    }

    @Transactional(readOnly = true)
    public List<ReservationResponse> mine(Long memberId) {
        return reservations.findByMemberIdOrderByStartAtDesc(memberId).stream()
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
        if (!r.getStartAt().isAfter(Instant.now())) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "This booking has already started, so it can no longer be changed.");
        }
        int attendees = request.attendees() == null ? r.getAttendees() : request.attendees();
        checkCapacity(r.getFacility(), attendees);
        String note = request.note() == null ? r.getNote() : cleanNote(request.note());
        r.updateDetails(attendees, note);
        return toResponse(r, false);
    }

    /**
     * Moves the member's booking to another start time at the same facility, keeping its length, in one locked
     * step: the new hours are checked exactly like a new booking (their own old hours do not count as taken),
     * and the old hours are freed only if the move succeeds. The new start may overlap the old hours.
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
        if (target.getId().equals(r.getFirstSlotId())) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "That is your current start time. Pick a different time.");
        }
        if (!target.getFacility().getId().equals(r.getFacility().getId())) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST,
                    "Choose a time at the same facility. To book somewhere else, cancel and book again.");
        }
        List<FacilitySlot> run = runs.consecutive(r.getFacility(), target, r.getHours().size());
        for (FacilitySlot slot : run) requireBookable(r.getFacility(), slot, r.getId());
        limits.check(memberId, target.getStartAt(), r.getId()); // the new date may fall in a fuller month

        String before = when(r);
        r.releaseHours();
        reservations.saveAndFlush(r); // frees the old hours first, so overlapping old and new hours cannot clash
        r.moveTo(run);
        try {
            reservations.saveAndFlush(r);
        } catch (DataIntegrityViolationException e) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, TAKEN);
        }
        events.publishEvent(new UserNotice(memberId, "Booking moved",
                r.getFacility().getName() + " moved from " + before + " to " + when(r) + "."));
        return toResponse(r, false);
    }

    /**
     * Cancels the member's own reservation, until the cutoff before the slot starts.
     * Cancelling twice gives the same answer. Someone else's reservation looks like it does not exist.
     */
    @Transactional
    public ReservationResponse cancel(Long reservationId, Long memberId) {
        Reservation found = ownedAndLocked(reservationId, memberId);
        if (found.getStatus() == ReservationStatus.CANCELLED || found.getStatus() == ReservationStatus.EXPIRED) {
            return toResponse(found, false);
        }
        // An unpaid booking can be given up at any time (nothing was paid); a paid or free one until the cutoff.
        if (found.getStatus() == ReservationStatus.CONFIRMED && !Instant.now().isBefore(cancelBy(found))) {
            throw new ResponseStatusException(HttpStatus.CONFLICT,
                    "Cancellation closed " + rules.cancellationCutoffHours() + " hours before the slot.");
        }
        found.cancel();
        boolean refunded = payments.refundIfPaid(found); // if the provider refuses, this whole cancel is undone
        events.publishEvent(new UserNotice(memberId, "Booking cancelled",
                found.getFacility().getName() + ", " + when(found) + " was cancelled."
                        + (refunded ? " " + BookingText.rupees(found.getAmountPaise()) + " will be refunded." : " The slot is free again.")));
        return toResponse(found, false);
    }

    /** An administrator cancels any reservation, at any time (for example when a facility closes). The member is told. */
    @Transactional
    public ReservationResponse cancelByAdmin(Long reservationId) {
        Reservation found = reservations.findById(reservationId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Reservation not found"));
        lockAndRefresh(found);
        if (found.getStatus() == ReservationStatus.CANCELLED || found.getStatus() == ReservationStatus.EXPIRED) {
            return toResponse(found, true);
        }
        found.cancel();
        boolean refunded = payments.refundIfPaid(found); // always a full refund when the venue cancels
        events.publishEvent(new UserNotice(found.getMember().getId(), "Booking cancelled by the administrator",
                found.getFacility().getName() + ", " + when(found) + " was cancelled by the administrator."
                        + (refunded ? " " + BookingText.rupees(found.getAmountPaise()) + " will be refunded." : "")));
        return toResponse(found, true);
    }

    // ---- shared checks

    /**
     * The slot must be usable right now: facility open, not started, not blocked, not already taken.
     * excludeReservationId is the booking being moved, whose own hours do not count as taken (null when booking).
     */
    private void requireBookable(Facility facility, FacilitySlot slot, Long excludeReservationId) {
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
        if (reservations.countHolds(slot.getId(), excludeReservationId) > 0) {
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
        if (r.getStatus() == ReservationStatus.PENDING_PAYMENT) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "Pay for this booking first, then it can be changed.");
        }
        if (r.getStatus() != ReservationStatus.CONFIRMED) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "This booking is no longer active, so it can no longer be changed.");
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
        entityManager.refresh(r, LockModeType.PESSIMISTIC_WRITE); // a locking read: waits for a payment in progress, sees the latest state
    }

    private static String cleanNote(String note) {
        return note == null || note.isBlank() ? null : note.trim();
    }

    /** The last moment a member can still cancel or move a booking. */
    private Instant cancelBy(Reservation r) {
        return r.getStartAt().minus(rules.cancellationCutoffHours(), ChronoUnit.HOURS);
    }

    private String when(Reservation r) {
        return BookingText.when(r, rules.zone());
    }

    /** One of the member's own bookings (used right after a payment, to show its new state). */
    @Transactional(readOnly = true)
    public ReservationResponse mineById(Long reservationId, Long memberId) {
        return reservations.findById(reservationId).filter(r -> r.getMember().getId().equals(memberId))
                .map(r -> toResponse(r, false))
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Reservation not found"));
    }

    ReservationResponse toResponse(Reservation r, boolean withMember) {
        Instant cancelBy = r.getStatus() == ReservationStatus.CONFIRMED || r.getStatus() == ReservationStatus.PENDING_PAYMENT ? cancelBy(r) : null;
        return ReservationResponse.from(r, cancelBy, withMember);
    }
}
