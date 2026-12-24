package com.greencollect.repository;

import java.time.LocalDate;
import java.util.List;
import java.util.Optional;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import com.greencollect.entity.PickupDay;

import jakarta.persistence.LockModeType;

public interface PickupDayRepository extends JpaRepository<PickupDay, Long> {

    @Query("""
            select d from PickupDay d join fetch d.society join fetch d.collector
            where d.date >= :from and (:societyId is null or d.society.id = :societyId)
              and (:collectorId is null or d.collector.id = :collectorId)
            order by d.date, d.id
            """)
    List<PickupDay> findUpcoming(@Param("from") LocalDate from, @Param("societyId") Long societyId,
                                 @Param("collectorId") Long collectorId);

    boolean existsBySocietyIdAndDate(Long societyId, LocalDate date);

    boolean existsBySocietyIdAndDateAndCollectorId(Long societyId, LocalDate date, Long collectorId);

    /** Locks the day, so bookings for its last place are handled one after the other. */
    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("select d from PickupDay d where d.society.id = :societyId and d.date = :date")
    Optional<PickupDay> lockBySocietyAndDate(@Param("societyId") Long societyId, @Param("date") LocalDate date);

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("select d from PickupDay d where d.id = :id")
    Optional<PickupDay> lockById(@Param("id") Long id);
}
