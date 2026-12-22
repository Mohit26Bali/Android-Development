package com.queueease.entity;

import jakarta.persistence.*;

/** A local business that publishes appointment slots and also runs a walk-in queue. */
@Entity
@Table(name = "service_provider")
public class ServiceProvider {
    @Id @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;
    @Column(nullable = false) private String name;
    @Column(nullable = false) private String category;
    @Column(nullable = false, length = 1000) private String description;
    @Column(nullable = false) private String area;
    @Column(nullable = false) private String address;
    private double rating;
    private int reviewCount;
    /** Indicative fee in rupees (shown as "from ₹X"). No payment is processed. */
    private int fee;
    /** Length of one appointment slot. */
    private int durationMinutes;
    /** Average minutes per walk-in customer; drives the queue wait estimate. */
    private int perCustomerMinutes;
    private int openHour;
    private int closeHour;
    private boolean active = true;
    /** Matches the bundled photo file name in the app (assets/images/providers/<slug>.jpg). */
    private String imageSlug;

    public ServiceProvider() {}
    public ServiceProvider(String name, String category, String description, String area, String address, double rating,
                           int reviewCount, int fee, int durationMinutes, int perCustomerMinutes, int openHour, int closeHour, String imageSlug) {
        this.name = name; this.category = category; this.description = description; this.area = area; this.address = address;
        this.rating = rating; this.reviewCount = reviewCount; this.fee = fee; this.durationMinutes = durationMinutes;
        this.perCustomerMinutes = perCustomerMinutes; this.openHour = openHour; this.closeHour = closeHour; this.imageSlug = imageSlug;
    }
    public Long getId() { return id; }
    public String getName() { return name; }
    public String getCategory() { return category; }
    public String getDescription() { return description; }
    public String getArea() { return area; }
    public String getAddress() { return address; }
    public double getRating() { return rating; }
    public int getReviewCount() { return reviewCount; }
    public int getFee() { return fee; }
    public int getDurationMinutes() { return durationMinutes; }
    public int getPerCustomerMinutes() { return perCustomerMinutes; }
    public int getOpenHour() { return openHour; }
    public int getCloseHour() { return closeHour; }
    public boolean isActive() { return active; }
    public String getImageSlug() { return imageSlug; }
}
