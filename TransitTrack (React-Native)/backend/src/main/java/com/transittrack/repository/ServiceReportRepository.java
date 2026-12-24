package com.transittrack.repository;

import java.time.Instant;
import java.util.List;
import java.util.Optional;

import org.springframework.data.domain.Limit;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import com.transittrack.entity.ReportStatus;
import com.transittrack.entity.ServiceReport;

import jakarta.persistence.LockModeType;

public interface ServiceReportRepository extends JpaRepository<ServiceReport, Long> {

    /** Newest first. A null filter means "any". */
    @Query("""
            select r from ServiceReport r join fetch r.route join fetch r.stop
            where (:status is null or r.status = :status)
              and (:routeId is null or r.route.id = :routeId)
            order by r.createdAt desc, r.id desc
            """)
    List<ServiceReport> search(@Param("status") ReportStatus status, @Param("routeId") Long routeId, Limit limit);

    /** Reports riders should still see as alerts: recent and not resolved. */
    @Query("""
            select r from ServiceReport r join fetch r.route join fetch r.stop
            where r.alertUntil > :now and r.status <> com.transittrack.entity.ReportStatus.RESOLVED
              and (:routeId is null or r.route.id = :routeId)
            order by r.createdAt desc, r.id desc
            """)
    List<ServiceReport> findCurrent(@Param("now") Instant now, @Param("routeId") Long routeId);

    @Query("""
            select r from ServiceReport r join fetch r.route join fetch r.stop
            where r.reporterId = :userId order by r.createdAt desc, r.id desc
            """)
    List<ServiceReport> findByReporter(@Param("userId") Long userId);

    @Query("select r from ServiceReport r join fetch r.route join fetch r.stop where r.id = :id")
    Optional<ServiceReport> findDetailed(@Param("id") Long id);

    @Query("select r from ServiceReport r join fetch r.route join fetch r.stop where r.clientKey = :key")
    Optional<ServiceReport> findByClientKey(@Param("key") String key);

    /** Locks the row, so two operators changing one report at the same moment are handled one after the other. */
    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("select r from ServiceReport r where r.id = :id")
    Optional<ServiceReport> findByIdForUpdate(@Param("id") Long id);
}
