package com.greencollect.repository;

import java.time.Instant;
import java.time.LocalDate;
import java.util.List;
import java.util.Optional;

import org.springframework.data.domain.Limit;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import com.greencollect.entity.CollectionRequest;
import com.greencollect.entity.CollectionStatus;

import jakarta.persistence.LockModeType;

public interface CollectionRequestRepository extends JpaRepository<CollectionRequest, Long> {

    /** Newest first. A null filter means "all"; a collector also sees requests nobody has taken yet. */
    @Query("""
            select r from CollectionRequest r
            where (:status is null or r.status = :status)
              and (:requesterId is null or r.requester.id = :requesterId)
              and (:societyId is null or r.society.id = :societyId)
              and (:collectorId is null or r.collector.id = :collectorId
                   or (r.collector is null and r.status = com.greencollect.entity.CollectionStatus.REQUESTED))
            order by r.createdAt desc, r.id desc
            """)
    List<CollectionRequest> search(@Param("status") CollectionStatus status, @Param("requesterId") Long requesterId, @Param("societyId") Long societyId,
                                    @Param("collectorId") Long collectorId, Limit limit);

    interface StatusCount {
        CollectionStatus getStatus();

        long getTotal();
    }

    /** The same rows as search, counted. */
    @Query("""
            select r.status as status, count(r) as total from CollectionRequest r
            where (:requesterId is null or r.requester.id = :requesterId)
              and (:societyId is null or r.society.id = :societyId)
              and (:collectorId is null or r.collector.id = :collectorId
                   or (r.collector is null and r.status = com.greencollect.entity.CollectionStatus.REQUESTED))
            group by r.status
            """)
    List<StatusCount> countByStatus(@Param("requesterId") Long requesterId, @Param("societyId") Long societyId,
                                    @Param("collectorId") Long collectorId);

    Optional<CollectionRequest> findByReference(String reference);

    Optional<CollectionRequest> findByClientKey(String clientKey);

    /** Locks the row, so two people changing one request at the same moment are handled one after the other. */
    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("select r from CollectionRequest r where r.id = :id")
    Optional<CollectionRequest> lockById(@Param("id") Long id);

    int countByPickupDayId(Long pickupDayId);

    boolean existsByPickupDayIdAndRequesterId(Long pickupDayId, Long requesterId);

    /** Only ids: each request is then locked and read fresh. */
    @Query("select r.id from CollectionRequest r where r.pickupDay.id = :dayId and r.status = :status order by r.id")
    List<Long> findIdsOnDay(@Param("dayId") Long dayId, @Param("status") CollectionStatus status);

    /** Everything still to do on or before this date, and what was already collected on it. */
    @Query("""
            select r from CollectionRequest r left join r.society s
            where r.collector.id = :collectorId
              and ((r.status = com.greencollect.entity.CollectionStatus.SCHEDULED and r.scheduledDate <= :date)
                or (r.status = com.greencollect.entity.CollectionStatus.COLLECTED
                    and r.collectedAt >= :from and r.collectedAt < :to))
            order by r.scheduledDate, s.name, r.address, r.id
            """)
    List<CollectionRequest> findStops(@Param("collectorId") Long collectorId, @Param("date") LocalDate date,
                                      @Param("from") Instant from, @Param("to") Instant to);

    @Query("""
            select r from CollectionRequest r
            where r.society.id = :societyId and r.collectedAt >= :from and r.collectedAt < :to
            """)
    List<CollectionRequest> findCollected(@Param("societyId") Long societyId, @Param("from") Instant from,
                                          @Param("to") Instant to);
}
