package com.venuehub.entity;

import java.time.Instant;
import java.util.ArrayList;
import java.util.List;

import org.hibernate.annotations.BatchSize;

import jakarta.persistence.CascadeType;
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
import jakarta.persistence.OneToMany;
import jakarta.persistence.OrderBy;
import jakarta.persistence.Table;

/**
 * A member's booking: one facility, one continuous stretch of one or more hours.
 *
 * One booking is ONE row here, however many hours it covers, so every limit, list, cancel and notice treats it as a
 * single booking. The hours themselves are the ReservationSlot rows (one per slot held); the unique key that stops
 * double booking lives there. startAt and endAt repeat the first hour's start and the last hour's end, so lists and
 * limit counts need no join. They are always set from the held slots, never typed.
 *
 * Money: amountPaise is hours x the facility's price per hour, copied when the booking is made so a later price change
 * never alters it. A booking with a price starts PENDING_PAYMENT: it holds its slots until payBy (expiresAt) and is
 * released if unpaid by then. A free one is CONFIRMED at once.
 *
 * Linked to: ReservationSlot (the hours), Facility, AppUser (the member), ReservationService and PaymentService (the writers).
 */
@Entity
@Table(name = "reservations")
public class Reservation {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "facility_id")
    private Facility facility;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "member_id")
    private AppUser member;

    @Column(nullable = false)
    private Instant startAt;

    @Column(nullable = false)
    private Instant endAt;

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

    // What the booking costs, in whole paise (0 = free), and, while it awaits payment, when the hold runs out.
    @Column(nullable = false, columnDefinition = "bigint not null default 0")
    private long amountPaise;

    private Instant expiresAt;

    // What the booking is for (optional). It only decided how many hours were allowed when the booking was made.
    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "purpose_id")
    private BookingPurpose purpose;

    @OneToMany(mappedBy = "reservation", cascade = CascadeType.ALL)
    @OrderBy("id ASC")
    @BatchSize(size = 50)
    private List<ReservationSlot> hours = new ArrayList<>();

    protected Reservation() {
    }

    /** Books the given slots, which must be consecutive and in time order (ReservationService checks that). */
    /** payBy null = nothing to pay, CONFIRMED at once; otherwise PENDING_PAYMENT until payBy. */
    public Reservation(Facility facility, AppUser member, List<FacilitySlot> run, int attendees, String note,
                       BookingPurpose purpose, long amountPaise, Instant payBy) {
        this.amountPaise = amountPaise;
        this.expiresAt = payBy;
        this.purpose = purpose;
        this.facility = facility;
        this.member = member;
        this.attendees = attendees;
        this.note = note;
        this.status = payBy == null ? ReservationStatus.CONFIRMED : ReservationStatus.PENDING_PAYMENT;
        this.createdAt = Instant.now();
        this.startAt = run.get(0).getStartAt();
        this.endAt = run.get(run.size() - 1).getEndAt();
        for (FacilitySlot slot : run) hours.add(new ReservationSlot(this, slot));
    }

    public void cancel() {
        this.status = ReservationStatus.CANCELLED;
        this.cancelledAt = Instant.now();
        this.expiresAt = null;
        releaseHours();
    }

    /** The payment arrived: the booking now stands. */
    public void markPaid() {
        this.status = ReservationStatus.CONFIRMED;
        this.expiresAt = null;
    }

    /** Not paid in time: the slots go back to everyone. */
    public void expire() {
        this.status = ReservationStatus.EXPIRED;
        releaseHours();
    }

    /** Changes how many people are coming and the note (the hours stay). */
    public void updateDetails(int attendees, String note) {
        this.attendees = attendees;
        this.note = note;
    }

    /**
     * Lets go of every held slot (their unique keys become NULL). Moving a booking does this first and saves,
     * so that moving onto hours that overlap its own old hours cannot trip the unique key half way.
     */
    public void releaseHours() {
        hours.forEach(ReservationSlot::release);
    }

    /** Holds a new run of slots of the same length instead of the old one. */
    public void moveTo(List<FacilitySlot> run) {
        for (int i = 0; i < hours.size(); i++) hours.get(i).moveTo(run.get(i));
        this.startAt = run.get(0).getStartAt();
        this.endAt = run.get(run.size() - 1).getEndAt();
    }

    public Long getId() { return id; }
    public Facility getFacility() { return facility; }
    public AppUser getMember() { return member; }
    public Instant getStartAt() { return startAt; }
    public Instant getEndAt() { return endAt; }
    public ReservationStatus getStatus() { return status; }
    public Instant getCreatedAt() { return createdAt; }
    public Instant getCancelledAt() { return cancelledAt; }
    public int getAttendees() { return attendees; }
    public String getNote() { return note; }
    public long getAmountPaise() { return amountPaise; }
    public Instant getExpiresAt() { return expiresAt; }
    public BookingPurpose getPurpose() { return purpose; }
    public List<ReservationSlot> getHours() { return hours; }
    /** The slot where the booking starts (used by the app to identify it). */
    public Long getFirstSlotId() { return hours.get(0).getSlot().getId(); }
}
