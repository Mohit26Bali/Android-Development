package com.transittrack.repository;

import java.util.List;

import org.springframework.data.jpa.repository.JpaRepository;

import com.transittrack.entity.ReportStatusHistory;

public interface ReportStatusHistoryRepository extends JpaRepository<ReportStatusHistory, Long> {

    List<ReportStatusHistory> findByReportIdOrderById(Long reportId);
}
