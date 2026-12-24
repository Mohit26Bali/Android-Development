package com.foodrescue.repository;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Optional;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import com.foodrescue.entity.Donation;
import com.foodrescue.entity.DonationCategory;
import com.foodrescue.entity.DonationStatus;

import jakarta.persistence.LockModeType;

public interface DonationRepository extends JpaRepository<Donation, Long> {

    // Discover screen: AVAILABLE and not past its available-until time, soonest first
    @Query("select d from Donation d where d.status = :status and d.availableUntil > :now "
            + "order by d.availableUntil asc")
    List<Donation> findOpen(@Param("status") DonationStatus status,
                            @Param("now") LocalDateTime now);

    // Same, filtered by category
    @Query("select d from Donation d where d.status = :status and d.availableUntil > :now "
            + "and d.category = :category order by d.availableUntil asc")
    List<Donation> findOpenByCategory(@Param("status") DonationStatus status,
                                      @Param("now") LocalDateTime now,
                                      @Param("category") DonationCategory category);

    // Donor screen: every donation this donor created, any status, newest first
    List<Donation> findByDonorIdOrderByCreatedAtDesc(Long donorId);

    // Operator screen: donations with the given status (RESERVED = waiting for pickup), soonest deadline first
    List<Donation> findByStatusOrderByAvailableUntilAsc(DonationStatus status);

    // Impact numbers
    long countByStatus(DonationStatus status);

    @Query("select count(d) from Donation d where d.status = :status and d.availableUntil > :now")
    long countOpen(@Param("status") DonationStatus status, @Param("now") LocalDateTime now);

    // Row lock: a second reservation waits here, then sees RESERVED and gets a 409
    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("select d from Donation d where d.id = :id")
    Optional<Donation> findByIdForUpdate(@Param("id") Long id);
}
