package com.venuehub.repository;

import java.util.List;
import java.util.Optional;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import com.venuehub.entity.Facility;

import jakarta.persistence.LockModeType;

public interface FacilityRepository extends JpaRepository<Facility, Long> {

    List<Facility> findByActiveTrueOrderByName();

    List<Facility> findAllByOrderByName();

    // Row lock: booking, cancelling and blocking the same facility run one after the other
    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("select f from Facility f where f.id = :id")
    Optional<Facility> findByIdForUpdate(@Param("id") Long id);
}
