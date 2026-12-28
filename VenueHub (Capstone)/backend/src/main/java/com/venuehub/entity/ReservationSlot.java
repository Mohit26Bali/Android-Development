package com.venuehub.entity;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.FetchType;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.Table;

/**
 * One hour of a booking: the link between a reservation and one facility slot it holds.
 *
 * A booking of 3 hours is ONE Reservation row and three ReservationSlot rows. The double-booking safety net lives
 * here: activeSlotId holds the slot id while the booking is CONFIRMED and is NULL once it is cancelled or moved
 * away. Its unique index lets the database refuse a second active hold on the same slot, while released rows
 * (NULL) never block it (MySQL allows many NULLs in a unique column).
 *
 * Linked to: Reservation (owns these rows), FacilitySlot (the hour that is held).
 */
@Entity
@Table(name = "reservation_slots")
public class ReservationSlot {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "reservation_id")
    private Reservation reservation;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "slot_id")
    private FacilitySlot slot;

    @Column(name = "active_slot_id", unique = true)
    private Long activeSlotId;

    protected ReservationSlot() {
    }

    ReservationSlot(Reservation reservation, FacilitySlot slot) {
        this.reservation = reservation;
        this.slot = slot;
        this.activeSlotId = slot.getId();
    }

    /** Lets go of the slot: the unique key no longer holds it. */
    void release() {
        this.activeSlotId = null;
    }

    /** Holds a different slot instead. */
    void moveTo(FacilitySlot newSlot) {
        this.slot = newSlot;
        this.activeSlotId = newSlot.getId();
    }

    public Long getId() { return id; }
    public FacilitySlot getSlot() { return slot; }
}
