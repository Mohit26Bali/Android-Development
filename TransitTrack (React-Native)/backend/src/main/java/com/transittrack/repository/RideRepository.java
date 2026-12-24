package com.transittrack.repository;

import java.util.List;
import java.util.Optional;

import org.springframework.data.jpa.repository.JpaRepository;

import com.transittrack.entity.Ride;

public interface RideRepository extends JpaRepository<Ride, Long> {

    List<Ride> findByUserIdAndEndedAtIsNull(Long userId);

    Optional<Ride> findByIdAndUserId(Long id, Long userId);

    int countByUserIdAndHelpedTrueAndSimulatedFalse(Long userId);
}
