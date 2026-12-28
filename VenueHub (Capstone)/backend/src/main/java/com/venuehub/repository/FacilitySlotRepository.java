package com.venuehub.repository;

import java.time.Instant;
import java.util.List;
import java.util.Optional;

import org.springframework.data.jpa.repository.JpaRepository;

import com.venuehub.entity.FacilitySlot;

public interface FacilitySlotRepository extends JpaRepository<FacilitySlot, Long> {

    List<FacilitySlot> findByFacilityIdAndActiveTrueAndStartAtGreaterThanEqualAndStartAtLessThanOrderByStartAt(
            Long facilityId, Instant from, Instant to);

    // Every slot of a facility in the window, also the switched-off ones (the administrator's day view)
    List<FacilitySlot> findByFacilityIdAndStartAtGreaterThanEqualAndStartAtLessThanOrderByStartAt(
            Long facilityId, Instant from, Instant to);

    boolean existsByFacilityIdAndStartAt(Long facilityId, Instant startAt);

    Optional<FacilitySlot> findByFacilityIdAndStartAt(Long facilityId, Instant startAt);
}
