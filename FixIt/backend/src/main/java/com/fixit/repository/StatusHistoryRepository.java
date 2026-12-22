package com.fixit.repository;

import com.fixit.entity.StatusHistory;
import java.util.List;
import org.springframework.data.jpa.repository.JpaRepository;

public interface StatusHistoryRepository extends JpaRepository<StatusHistory, Long> {
    List<StatusHistory> findByRequestIdOrderByChangedAtAscIdAsc(Long requestId);
    long countByRequestId(Long requestId);
}
