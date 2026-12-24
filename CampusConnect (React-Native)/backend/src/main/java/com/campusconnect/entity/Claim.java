package com.campusconnect.entity;

import java.time.Instant;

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
@Table(name = "claims", indexes = @Index(columnList = "status, createdAt"))
public class Claim {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false, unique = true, length = 20)
    private String reference;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "item_id")
    private LostFoundItem item;

    // Null for a guest
    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "claimant_id")
    private AppUser claimant;

    // The claimant's own "lost" post, which is closed together with this
    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "lost_item_id")
    private LostFoundItem lostItem;

    @Column(nullable = false, length = 60)
    private String claimantName;

    @Column(nullable = false, length = 20)
    private String contact;

    @Column(nullable = false, length = 500)
    private String identifyingDetails;

    @Enumerated(EnumType.STRING)
    @JdbcTypeCode(SqlTypes.VARCHAR)
    @Column(nullable = false, length = 20)
    private ClaimStatus status;

    @Column(length = 300)
    private String decisionNote;

    // Shown to the claimant after approval, typed in by the desk at pickup
    @Column(length = 6)
    private String pickupCode;

    private Instant handedOverAt;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "reviewer_id")
    private AppUser reviewer;

    @Column(unique = true, length = 64)
    private String clientKey;

    @Column(nullable = false, updatable = false)
    private Instant createdAt;

    private Instant reviewedAt;

    protected Claim() {
    }

    public Claim(String reference, LostFoundItem item, AppUser claimant, LostFoundItem lostItem, String claimantName,
                 String contact, String identifyingDetails, String clientKey, Instant createdAt) {
        this.reference = reference;
        this.item = item;
        this.claimant = claimant;
        this.lostItem = lostItem;
        this.claimantName = claimantName;
        this.contact = contact;
        this.identifyingDetails = identifyingDetails;
        this.clientKey = clientKey;
        this.createdAt = createdAt;
        this.status = ClaimStatus.SUBMITTED;
    }

    public void approve(AppUser by, String note, String code, Instant now) {
        decide(ClaimStatus.APPROVED, by, note, now);
        this.pickupCode = code;
    }

    /** by is null when the item went to somebody else. */
    public void reject(AppUser by, String note, Instant now) {
        decide(ClaimStatus.REJECTED, by, note, now);
    }

    private void decide(ClaimStatus to, AppUser by, String note, Instant now) {
        this.status = to;
        this.reviewer = by;
        this.decisionNote = note;
        this.reviewedAt = now;
    }

    public void handOver(Instant now) {
        this.handedOverAt = now;
    }

    public Long getId() { return id; }
    public String getReference() { return reference; }
    public LostFoundItem getItem() { return item; }
    public AppUser getClaimant() { return claimant; }
    public LostFoundItem getLostItem() { return lostItem; }
    public String getClaimantName() { return claimantName; }
    public String getContact() { return contact; }
    public String getIdentifyingDetails() { return identifyingDetails; }
    public ClaimStatus getStatus() { return status; }
    public String getDecisionNote() { return decisionNote; }
    public String getPickupCode() { return pickupCode; }
    public Instant getHandedOverAt() { return handedOverAt; }
    public Instant getCreatedAt() { return createdAt; }
    public Instant getReviewedAt() { return reviewedAt; }
}
