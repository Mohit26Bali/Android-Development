package com.campusconnect.entity;

import java.time.Instant;
import java.time.LocalDate;

import org.hibernate.annotations.JdbcTypeCode;
import org.hibernate.type.SqlTypes;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.FetchType;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Index;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.Table;

@Entity
@Table(name = "lost_found_items", indexes = @Index(columnList = "status, reportType, eventDate"))
public class LostFoundItem {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    // Random, so it works like a key: a guest proves with it that this is their post
    @Column(nullable = false, unique = true, length = 20)
    private String reference;

    // Null for a guest
    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "reporter_id")
    private AppUser reporter;

    @Column(length = 60)
    private String reporterName;

    @Column(length = 20)
    private String contact;

    @Enumerated(EnumType.STRING)
    @JdbcTypeCode(SqlTypes.VARCHAR)
    @Column(nullable = false, length = 20)
    private ReportType reportType;

    @Enumerated(EnumType.STRING)
    @JdbcTypeCode(SqlTypes.VARCHAR)
    @Column(nullable = false, length = 20)
    private ItemCategory category;

    @Column(nullable = false, length = 80)
    private String itemName;

    @Column(length = 500)
    private String description;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "location_id")
    private CampusLocation location;

    @Column(nullable = false)
    private LocalDate eventDate;

    // Public: what a claimant is asked
    @Column(length = 160)
    private String question;

    // The answer. Only for the desk and the finder
    @Column(length = 300)
    private String privateDetail;

    @Enumerated(EnumType.STRING)
    @JdbcTypeCode(SqlTypes.VARCHAR)
    @Column(nullable = false, length = 20)
    private ItemStatus status;

    // When the desk got it from the finder
    private Instant receivedAt;

    @Column(nullable = false)
    private boolean hasPhoto;

    // Random text from the phone: sending the same report twice stores it once
    @Column(unique = true, length = 64)
    private String clientKey;

    @Column(nullable = false, updatable = false)
    private Instant createdAt;

    protected LostFoundItem() {
    }

    public LostFoundItem(String reference, AppUser reporter, String reporterName, String contact, ReportType reportType,
                         ItemCategory category, String itemName, String description, CampusLocation location,
                         LocalDate eventDate, String question, String privateDetail, String clientKey, Instant createdAt) {
        this.reference = reference;
        this.reporter = reporter;
        this.reporterName = reporterName;
        this.contact = contact;
        this.reportType = reportType;
        this.category = category;
        this.itemName = itemName;
        this.description = description;
        this.location = location;
        this.eventDate = eventDate;
        this.question = question;
        this.privateDetail = privateDetail;
        this.clientKey = clientKey;
        this.createdAt = createdAt;
        this.status = ItemStatus.OPEN; // always, whatever the client sends
    }

    public void setStatus(ItemStatus status) {
        this.status = status;
    }

    public void received(Instant now) {
        if (receivedAt == null) {
            receivedAt = now;
        }
    }

    public void setHasPhoto(boolean hasPhoto) {
        this.hasPhoto = hasPhoto;
    }

    /** A found item of which the public only sees the category, the place and the date. */
    public boolean isLimited() {
        return reportType == ReportType.FOUND && category.sensitive();
    }

    public Long getId() { return id; }
    public String getReference() { return reference; }
    public AppUser getReporter() { return reporter; }
    public String getReporterName() { return reporterName; }
    public String getContact() { return contact; }
    public ReportType getReportType() { return reportType; }
    public ItemCategory getCategory() { return category; }
    public String getItemName() { return itemName; }
    public String getDescription() { return description; }
    public CampusLocation getLocation() { return location; }
    public LocalDate getEventDate() { return eventDate; }
    public String getQuestion() { return question; }
    public String getPrivateDetail() { return privateDetail; }
    public ItemStatus getStatus() { return status; }
    public Instant getReceivedAt() { return receivedAt; }
    public boolean isHasPhoto() { return hasPhoto; }
    public Instant getCreatedAt() { return createdAt; }
}
