package com.transittrack.repository;

import java.time.Instant;
import java.util.List;
import java.util.Optional;

import org.springframework.data.jpa.repository.JpaRepository;

import com.transittrack.entity.CrowdReport;

public interface CrowdReportRepository extends JpaRepository<CrowdReport, Long> {

    Optional<CrowdReport> findByRouteIdAndDeviceKey(Long routeId, String deviceKey);

    List<CrowdReport> findByRouteIdAndReportedAtAfter(Long routeId, Instant since);
}
