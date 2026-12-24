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
import jakarta.persistence.PrePersist;
import jakarta.persistence.Table;

@Entity
@Table(name = "donations")
public class Donation {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    // The donor account that created this donation (for "my donations")
    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "donor_id", nullable = false)
    private AppUser donor;

    // Copy of the donor's display name, so cards need no join
    @Column(nullable = false, length = 100)
    private String donorName;

    @Column(nullable = false, length = 120)
    private String title;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 30)
    private DonationCategory category;

    @Column(length = 1000)
    private String description;

    // Optional note, e.g. "contains nuts"
    @Column(length = 255)
    private String allergenNote;

    @Column(nullable = false)
    private int quantity;

    @Column(nullable = false, length = 30)
    private String unit;

    @Column(nullable = false, length = 255)
    private String pickupLocation;

    @Column(nullable = false)
    private LocalDateTime availableUntil;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 20)
    private DonationStatus status = DonationStatus.AVAILABLE;

    @Column(nullable = false, updatable = false)
    private LocalDateTime createdAt;

    // True once the donor has added a photo of the food (the picture itself is in donation_photos)
    @Column(nullable = false, columnDefinition = "boolean default false")
    private boolean hasPhoto;

    protected Donation() {
    }

    public Donation(AppUser donor, String donorName, String title, DonationCategory category, String description,
                    String allergenNote, int quantity, String unit, String pickupLocation,
                    LocalDateTime availableUntil) {
        this.donor = donor;
        this.donorName = donorName;
        this.title = title;
        this.category = category;
        this.description = description;
        this.allergenNote = allergenNote;
        this.quantity = quantity;
        this.unit = unit;
        this.pickupLocation = pickupLocation;
        this.availableUntil = availableUntil;
    }

    @PrePersist
    void onCreate() {
        this.createdAt = LocalDateTime.now();
    }

    public Long getId() { return id; }
    public AppUser getDonor() { return donor; }
    public String getDonorName() { return donorName; }
    public String getTitle() { return title; }
    public DonationCategory getCategory() { return category; }
    public String getDescription() { return description; }
    public String getAllergenNote() { return allergenNote; }
    public int getQuantity() { return quantity; }
    public String getUnit() { return unit; }
    public String getPickupLocation() { return pickupLocation; }
    public LocalDateTime getAvailableUntil() { return availableUntil; }
    public DonationStatus getStatus() { return status; }
    public LocalDateTime getCreatedAt() { return createdAt; }

    /** The donor's corrections. Category, donor and status are not changed here. */
    public void update(String title, String description, String allergenNote, int quantity, String unit,
                       String pickupLocation, LocalDateTime availableUntil) {
        this.title = title;
        this.description = description;
        this.allergenNote = allergenNote;
        this.quantity = quantity;
        this.unit = unit;
        this.pickupLocation = pickupLocation;
        this.availableUntil = availableUntil;
    }

    public boolean isHasPhoto() { return hasPhoto; }

    public void setStatus(DonationStatus status) { this.status = status; }
    public void setHasPhoto(boolean hasPhoto) { this.hasPhoto = hasPhoto; }
}
