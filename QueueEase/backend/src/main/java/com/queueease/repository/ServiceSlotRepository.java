package com.queueease.repository;

import com.queueease.entity.ServiceSlot;
import jakarta.persistence.LockModeType;
import java.time.LocalDateTime;
import java.util.List;
import java.util.Optional;
import org.springframework.data.jpa.repository.*;
import org.springframework.data.repository.query.Param;

public interface ServiceSlotRepository extends JpaRepository<ServiceSlot, Long> {
    List<ServiceSlot> findByProviderIdAndStartTimeGreaterThanEqualAndStartTimeLessThanOrderByStartTimeAsc(Long providerId, LocalDateTime from, LocalDateTime to);

    /** SELECT ... FOR UPDATE: a second person booking the same slot waits here until the first transaction finishes. */
    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("select s from ServiceSlot s where s.id = :id")
    Optional<ServiceSlot> findByIdForUpdate(@Param("id") Long id);

    /** Soonest still-free slot in the future, shown on the provider cards as "Next: Today 4:30 PM". */
    Optional<ServiceSlot> findFirstByProviderIdAndStatusAndStartTimeAfterOrderByStartTimeAsc(Long providerId, ServiceSlot.Status status, LocalDateTime after);

    @Query("select s.startTime from ServiceSlot s where s.provider.id = :pid and s.startTime >= :from and s.startTime < :to")
    List<LocalDateTime> existingStarts(@Param("pid") Long providerId, @Param("from") LocalDateTime from, @Param("to") LocalDateTime to);

    long countByProviderIdAndStatusAndStartTimeBetween(Long providerId, ServiceSlot.Status status, LocalDateTime from, LocalDateTime to);
}
