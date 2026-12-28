package com.venuehub.service;

import java.time.Instant;
import java.util.List;

import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import com.venuehub.dto.request.ReviewRequest;
import com.venuehub.dto.response.RatingResponse;
import com.venuehub.dto.response.ReviewResponse;
import com.venuehub.dto.response.ReviewsResponse;
import com.venuehub.entity.AppUser;
import com.venuehub.entity.Facility;
import com.venuehub.entity.Review;
import com.venuehub.repository.AppUserRepository;
import com.venuehub.repository.FacilityRepository;
import com.venuehub.repository.ReservationRepository;
import com.venuehub.repository.ReviewRepository;

/**
 * Ratings and reviews of facilities.
 *
 * Rules: one review per member per facility (writing again edits it); only a member with a CONFIRMED booking at the
 * facility that has already ENDED may write a NEW one (a review you already have can always be edited); a member can delete their own. Everyone logged in can read them.
 *
 * Linked to: FacilityController (the endpoints), ReservationRepository (has the member used it?).
 */
@Service
public class ReviewService {

    private final ReviewRepository reviews;
    private final FacilityRepository facilities;
    private final AppUserRepository users;
    private final ReservationRepository reservations;

    public ReviewService(ReviewRepository reviews, FacilityRepository facilities, AppUserRepository users, ReservationRepository reservations) {
        this.reviews = reviews;
        this.facilities = facilities;
        this.users = users;
        this.reservations = reservations;
    }

    @Transactional(readOnly = true)
    public ReviewsResponse list(Long facilityId, Long viewerId, boolean viewerIsMember) {
        requireFacility(facilityId);
        List<Review> all = reviews.findByFacilityIdOrderByUpdatedAtDesc(facilityId);
        double average = all.isEmpty() ? 0 : round(all.stream().mapToInt(Review::getRating).average().orElse(0));
        ReviewResponse mine = all.stream().filter(r -> r.getMember().getId().equals(viewerId)).findFirst()
                .map(r -> ReviewResponse.from(r, viewerId)).orElse(null);
        // A member may write once they have used the place, and may always edit or delete a review they already have.
        boolean canReview = viewerIsMember && (mine != null || hasUsed(viewerId, facilityId));
        return new ReviewsResponse(average, all.size(), canReview, mine, all.stream().map(r -> ReviewResponse.from(r, viewerId)).toList());
    }

    /** Creates the member's review, or replaces the one they already wrote. */
    @Transactional
    public ReviewResponse write(Long facilityId, Long memberId, ReviewRequest request) {
        Facility facility = requireFacility(facilityId);
        Review review = reviews.findByFacilityIdAndMemberId(facilityId, memberId).orElse(null);
        if (review == null && !hasUsed(memberId, facilityId)) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "You can review a facility after one of your bookings there has ended.");
        }
        String comment = request.comment() == null || request.comment().isBlank() ? null : request.comment().trim();
        if (review == null) {
            AppUser member = users.getReferenceById(memberId);
            review = reviews.save(new Review(facility, member, request.rating(), comment));
        } else {
            review.edit(request.rating(), comment);
        }
        return ReviewResponse.from(review, memberId);
    }

    @Transactional
    public void deleteMine(Long facilityId, Long memberId) {
        Review review = reviews.findByFacilityIdAndMemberId(facilityId, memberId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "You have not reviewed this facility."));
        reviews.delete(review);
    }

    /** The stars shown on every facility card, in one query. */
    @Transactional(readOnly = true)
    public List<RatingResponse> ratings() {
        return reviews.summaries().stream()
                .map(row -> new RatingResponse((Long) row[0], round(((Number) row[1]).doubleValue()), ((Number) row[2]).longValue()))
                .toList();
    }

    // ---- helpers

    private boolean hasUsed(Long memberId, Long facilityId) {
        return reservations.existsConfirmedEnded(memberId, facilityId, Instant.now());
    }

    private Facility requireFacility(Long id) {
        return facilities.findById(id).filter(Facility::isActive)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Facility not found"));
    }

    private static double round(double value) {
        return Math.round(value * 10.0) / 10.0;
    }
}
