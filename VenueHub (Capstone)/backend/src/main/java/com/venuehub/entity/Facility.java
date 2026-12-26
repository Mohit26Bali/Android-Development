package com.venuehub.entity;

import java.time.Instant;
import java.time.LocalTime;
import java.time.ZoneId;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Table;

/** A room, court or hall that members can book. */
@Entity
@Table(name = "facilities")
public class Facility {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false, length = 100)
    private String name;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 20)
    private FacilityType type;

    @Column(nullable = false, length = 500)
    private String description;

    @Column(nullable = false, length = 150)
    private String location;

    @Column(nullable = false)
    private int capacity;

    // Shown on the facility detail screen before booking
    @Column(nullable = false, length = 500)
    private String rules;

    @Column(nullable = false)
    private LocalTime openingTime;

    @Column(nullable = false)
    private LocalTime closingTime;

    // True once an administrator has added a photo (the picture is a file, see FacilityPhotoService)
    @Column(nullable = false)
    private boolean hasPhoto;

    @Column(nullable = false)
    private boolean active = true;

    protected Facility() {
    }

    public Facility(String name, FacilityType type, String description, String location, int capacity, String rules,
                    LocalTime openingTime, LocalTime closingTime) {
        update(name, type, description, location, capacity, rules, openingTime, closingTime);
    }

    public void update(String name, FacilityType type, String description, String location, int capacity,
                       String rules, LocalTime openingTime, LocalTime closingTime) {
        this.name = name;
        this.type = type;
        this.description = description;
        this.location = location;
        this.capacity = capacity;
        this.rules = rules;
        this.openingTime = openingTime;
        this.closingTime = closingTime;
    }

    /** True when a slot starting at this moment lies fully inside the opening hours. */
    public boolean isOpenFor(Instant slotStart, int slotMinutes, ZoneId zone) {
        LocalTime start = slotStart.atZone(zone).toLocalTime();
        return !start.isBefore(openingTime) && !start.plusMinutes(slotMinutes).isAfter(closingTime);
    }

    public Long getId() { return id; }
    public String getName() { return name; }
    public FacilityType getType() { return type; }
    public String getDescription() { return description; }
    public String getLocation() { return location; }
    public int getCapacity() { return capacity; }
    public String getRules() { return rules; }
    public LocalTime getOpeningTime() { return openingTime; }
    public LocalTime getClosingTime() { return closingTime; }
    public boolean isHasPhoto() { return hasPhoto; }
    public boolean isActive() { return active; }

    public void setHasPhoto(boolean hasPhoto) { this.hasPhoto = hasPhoto; }
    public void setActive(boolean active) { this.active = active; }
}
