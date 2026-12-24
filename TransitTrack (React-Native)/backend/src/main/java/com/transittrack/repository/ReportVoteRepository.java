package com.transittrack.repository;

import java.util.Optional;

import org.springframework.data.jpa.repository.JpaRepository;

import com.transittrack.entity.ReportVote;

public interface ReportVoteRepository extends JpaRepository<ReportVote, Long> {

    Optional<ReportVote> findByReportIdAndDeviceKey(Long reportId, String deviceKey);

    int countByReportIdAndConfirms(Long reportId, boolean confirms);
}
