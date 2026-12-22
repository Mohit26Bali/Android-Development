package com.queueease.repository;

import com.queueease.entity.QueueState;
import java.time.LocalDate;
import java.util.List;
import java.util.Optional;
import jakarta.persistence.LockModeType;
import org.springframework.data.jpa.repository.*;
import org.springframework.data.repository.query.Param;

public interface QueueStateRepository extends JpaRepository<QueueState, Long> {
    Optional<QueueState> findByProviderIdAndQueueDate(Long providerId, LocalDate date);
    List<QueueState> findByQueueDate(LocalDate date);

    /** Locks the counter row so two people taking a token at the same instant get different numbers. */
    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("select q from QueueState q where q.providerId = :pid and q.queueDate = :date")
    Optional<QueueState> findForUpdate(@Param("pid") Long providerId, @Param("date") LocalDate date);
}
