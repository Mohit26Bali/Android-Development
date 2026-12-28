package com.venuehub.entity;

import java.time.Instant;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.FetchType;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.Table;
import jakarta.persistence.UniqueConstraint;

/**
 * A member's rating (1 to 5 stars) and short comment about a facility. One review per member per facility: writing again
 * EDITS it, so nobody can pile up five-star reviews of the same place. Only a member whose booking there has ended may
 * write one (checked by ReviewService), so a review always comes from someone who has actually used the place.
 *
 * Linked to: ReviewService (the rules), FacilityController (the endpoints), ReviewSeed (sample reviews).
 */
@Entity
@Table(name = "reviews", uniqueConstraints = @UniqueConstraint(name = "uk_review_member_facility", columnNames = {"facility_id", "member_id"}))
public class Review {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    private Facility facility;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    private AppUser member;

    @Column(nullable = false)
    private int rating;

    @Column(length = 500)
    private String comment;

    @Column(nullable = false)
    private Instant createdAt = Instant.now();

    @Column(nullable = false)
    private Instant updatedAt = Instant.now();

    protected Review() {
    }

    public Review(Facility facility, AppUser member, int rating, String comment) {
        this.facility = facility;
        this.member = member;
        this.rating = rating;
        this.comment = comment;
    }

    public void edit(int rating, String comment) {
        this.rating = rating;
        this.comment = comment;
        this.updatedAt = Instant.now();
    }

    public Long getId() { return id; }
    public Facility getFacility() { return facility; }
    public AppUser getMember() { return member; }
    public int getRating() { return rating; }
    public String getComment() { return comment; }
    public Instant getCreatedAt() { return createdAt; }
    public Instant getUpdatedAt() { return updatedAt; }
}
