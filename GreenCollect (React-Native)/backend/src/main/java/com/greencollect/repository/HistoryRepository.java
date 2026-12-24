package com.greencollect.repository;

import java.util.List;

import org.springframework.data.jpa.repository.JpaRepository;

import com.greencollect.entity.CollectionStatusHistory;

public interface HistoryRepository extends JpaRepository<CollectionStatusHistory, Long> {

    List<CollectionStatusHistory> findByRequestIdOrderById(Long requestId);
}
