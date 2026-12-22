package com.queueease.repository;

import com.queueease.entity.QueueToken;
import java.time.LocalDate;
import java.util.List;
import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;

public interface QueueTokenRepository extends JpaRepository<QueueToken, Long> {
    List<QueueToken> findByUserIdAndQueueDateOrderByIssuedAtDesc(Long userId, LocalDate date);
    Optional<QueueToken> findFirstByUserIdAndProviderIdAndQueueDateAndStatus(Long userId, Long providerId, LocalDate date, QueueToken.Status status);
}
