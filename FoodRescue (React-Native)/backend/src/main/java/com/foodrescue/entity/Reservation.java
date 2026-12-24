package com.foodrescue.entity;

import java.time.LocalDateTime;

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

@Entity
@Table(name = "reservations")
public class Reservation {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "donation_id", nullable = false)
    private Donation donation;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "organisation_id", nullable = false)
    private Organisation organisation;

    @Column(nullable = false, updatable = false)
    private LocalDateTime reservedAt;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 20)
    private ReservationStatus status = ReservationStatus.RESERVED;

    @Column(length = 255)
    private String pickupNote;

    protected Reservation() {
    }

    public Reservation(Donation donation, Organisation organisation, String pickupNote) {
        this.donation = donation;
        this.organisation = organisation;
        this.pickupNote = pickupNote;
        this.reservedAt = LocalDateTime.now();
    }

    public Long getId() { return id; }
    public Donation getDonation() { return donation; }
    public Organisation getOrganisation() { return organisation; }
    public LocalDateTime getReservedAt() { return reservedAt; }
    public ReservationStatus getStatus() { return status; }
    public String getPickupNote() { return pickupNote; }

    public void setStatus(ReservationStatus status) { this.status = status; }
}
