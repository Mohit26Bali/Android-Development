package com.venuehub.entity;

import java.time.Instant;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.FetchType;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.Table;

/**
 * A member's booking of one slot.
 *
 * activeSlotId is the safety net against double booking: it holds the slot id while the booking
 * is CONFIRMED and is NULL once cancelled. Its unique index lets the database refuse a second
 * active booking of the same slot, while cancelled bookings (NULL) never block it.
 */
@Entity
@Table(name = "reservations")
public class Reservation {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "slot_id")
    private FacilitySlot slot;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "facility_id")
    private Facility facility;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "member_id")
    private AppUser member;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 20)
    private ReservationStatus status;

    @Column(nullable = false)
    private Instant createdAt;

    private Instant cancelledAt;

    // How many people will use the facility (never more than its capacity) and an optional note
    @Column(nullable = false)
    private int attendees;

    @Column(length = 200)
    private String note;

    @Column(name = "active_slot_id", unique = true)
    private Long activeSlotId;

    protected Reservation() {
    }

    public Reservation(FacilitySlot slot, AppUser member, int attendees, String note) {
        this.attendees = attendees;
        this.note = note;
        this.slot = slot;
        this.facility = slot.getFacility();
        this.member = member;
        this.status = ReservationStatus.CONFIRMED;
        this.createdAt = Instant.now();
        this.activeSlotId = slot.getId();
    }

    public void cancel() {
        this.status = ReservationStatus.CANCELLED;
        this.cancelledAt = Instant.now();
        this.activeSlotId = null;
    }

    /** Changes how many people are coming and the note (the slot stays). */
    public void updateDetails(int attendees, String note) {
        this.attendees = attendees;
        this.note = note;
    }

    /** Moves the booking to another slot. The unique active_slot_id moves with it. */
    public void moveTo(FacilitySlot newSlot) {
        this.slot = newSlot;
        this.activeSlotId = newSlot.getId();
    }

    public Long getId() { return id; }
    public FacilitySlot getSlot() { return slot; }
    public Facility getFacility() { return facility; }
    public AppUser getMember() { return member; }
    public ReservationStatus getStatus() { return status; }
    public Instant getCreatedAt() { return createdAt; }
    public Instant getCancelledAt() { return cancelledAt; }
    public int getAttendees() { return attendees; }
    public String getNote() { return note; }
}
