package com.venuehub.entity;

import java.time.Instant;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.FetchType;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.Table;

/** A period when a facility cannot be booked (maintenance, private use). */
@Entity
@Table(name = "facility_blocks")
public class FacilityBlock {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "facility_id")
    private Facility facility;

    @Column(name = "start_at", nullable = false)
    private Instant startAt;

    @Column(name = "end_at", nullable = false)
    private Instant endAt;

    @Column(nullable = false, length = 200)
    private String reason;

    @Column(nullable = false)
    private Long createdBy;

    protected FacilityBlock() {
    }

    public FacilityBlock(Facility facility, Instant startAt, Instant endAt, String reason, Long createdBy) {
        this.facility = facility;
        this.startAt = startAt;
        this.endAt = endAt;
        this.reason = reason;
        this.createdBy = createdBy;
    }

    public Long getId() { return id; }
    public Facility getFacility() { return facility; }
    public Instant getStartAt() { return startAt; }
    public Instant getEndAt() { return endAt; }
    public String getReason() { return reason; }
    public Long getCreatedBy() { return createdBy; }
}
