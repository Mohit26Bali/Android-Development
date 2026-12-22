package com.pantrypal.repository;

import com.pantrypal.entity.ConsumptionLog;
import java.time.LocalDateTime;
import org.springframework.data.jpa.repository.JpaRepository;

public interface ConsumptionLogRepository extends JpaRepository<ConsumptionLog, Long> {
    long countBySaved(boolean saved);
    long countByConsumedAtAfter(LocalDateTime since);
}
