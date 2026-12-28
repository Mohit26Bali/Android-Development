package com.venuehub.entity;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Table;

/**
 * What a booking is FOR (a wedding, a team meeting, a coaching session). Each purpose has its own longest booking, so
 * the same hall can be booked for 8 hours for a wedding but only 2 for a class.
 *
 * facilityType says where the purpose makes sense (a wedding is for a hall, not a court); null means any facility.
 * A purpose can only SHORTEN what a facility allows: the facility's own maxHours is always the upper limit.
 *
 * Linked to: Reservation (the chosen purpose), PurposeService (the rules), SlotRunService (checks the hours).
 */
@Entity
@Table(name = "booking_purposes")
public class BookingPurpose {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false, unique = true, length = 60)
    private String name;

    @Enumerated(EnumType.STRING)
    @Column(length = 20)
    private FacilityType facilityType;

    @Column(nullable = false)
    private int maxHours;

    @Column(nullable = false)
    private boolean active = true;

    protected BookingPurpose() {
    }

    public BookingPurpose(String name, FacilityType facilityType, int maxHours) {
        update(name, facilityType, maxHours);
    }

    public void update(String name, FacilityType facilityType, int maxHours) {
        this.name = name;
        this.facilityType = facilityType;
        this.maxHours = maxHours;
    }

    /** True when this purpose can be chosen at the given facility. */
    public boolean appliesTo(Facility facility) {
        return facilityType == null || facilityType == facility.getType();
    }

    /** The longest booking for this purpose at this facility: never above the facility's own limit. */
    public int effectiveMaxHours(Facility facility) {
        return Math.min(maxHours, facility.getMaxHours());
    }

    public Long getId() { return id; }
    public String getName() { return name; }
    public FacilityType getFacilityType() { return facilityType; }
    public int getMaxHours() { return maxHours; }
    public boolean isActive() { return active; }
    public void setActive(boolean active) { this.active = active; }
}
