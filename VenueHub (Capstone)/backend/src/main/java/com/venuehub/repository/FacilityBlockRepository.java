package com.venuehub.repository;

import java.time.Instant;
import java.util.List;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import com.venuehub.entity.FacilityBlock;

public interface FacilityBlockRepository extends JpaRepository<FacilityBlock, Long> {

    List<FacilityBlock> findByFacilityIdOrderByStartAtDesc(Long facilityId);

    // Blocks that overlap the window [from, to)
    @Query("select b from FacilityBlock b where b.facility.id = :facilityId and b.startAt < :to and b.endAt > :from")
    List<FacilityBlock> findOverlapping(@Param("facilityId") Long facilityId,
                                        @Param("from") Instant from, @Param("to") Instant to);
}
