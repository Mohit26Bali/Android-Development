package com.venuehub.repository;

import java.time.Instant;
import java.util.List;
import java.util.Set;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import com.venuehub.entity.Reservation;
import com.venuehub.entity.ReservationStatus;

public interface ReservationRepository extends JpaRepository<Reservation, Long> {

    boolean existsBySlotIdAndStatus(Long slotId, ReservationStatus status);

    boolean existsByMemberId(Long memberId);

    @Query("select r.slot.id from Reservation r where r.facility.id = :facilityId and r.status = 'CONFIRMED' "
            + "and r.slot.startAt >= :from and r.slot.startAt < :to")
    Set<Long> bookedSlotIds(@Param("facilityId") Long facilityId, @Param("from") Instant from, @Param("to") Instant to);

    // Confirmed bookings inside [from, to) of one facility (used before accepting a block)
    @Query("select count(r) from Reservation r where r.facility.id = :facilityId and r.status = 'CONFIRMED' "
            + "and r.slot.startAt < :to and r.slot.endAt > :from")
    long countConfirmedOverlapping(@Param("facilityId") Long facilityId, @Param("from") Instant from, @Param("to") Instant to);

    List<Reservation> findByMemberIdOrderBySlotStartAtDesc(Long memberId);

    // How many upcoming confirmed bookings a member holds (for the booking limit)
    long countByMemberIdAndStatusAndSlotStartAtAfter(Long memberId, ReservationStatus status, Instant after);

    // Upcoming confirmed bookings of a facility (a facility with some cannot be switched off)
    @Query("select count(r) from Reservation r where r.facility.id = :facilityId and r.status = 'CONFIRMED' and r.slot.startAt > :now")
    long countUpcomingConfirmed(@Param("facilityId") Long facilityId, @Param("now") Instant now);

    @Query("select r from Reservation r where (:status is null or r.status = :status) "
            + "and (:from is null or r.slot.startAt >= :from) and (:to is null or r.slot.startAt < :to) "
            + "order by r.slot.startAt desc")
    Page<Reservation> search(@Param("status") ReservationStatus status, @Param("from") Instant from,
                             @Param("to") Instant to, Pageable pageable);
}
