package com.venuehub.repository;

import java.util.List;
import java.util.Optional;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;

import com.venuehub.entity.Review;

public interface ReviewRepository extends JpaRepository<Review, Long> {

    List<Review> findByFacilityIdOrderByUpdatedAtDesc(Long facilityId);

    Optional<Review> findByFacilityIdAndMemberId(Long facilityId, Long memberId);

    // One row per reviewed facility: [facility id, average rating, number of reviews]
    @Query("select r.facility.id, avg(r.rating), count(r) from Review r group by r.facility.id")
    List<Object[]> summaries();
}
