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

    // Is this slot held by a booking that is confirmed OR awaiting payment (other than excludeId, the booking being moved)?
    @Query("select count(h) from Reservation r join r.hours h where h.slot.id = :slotId and r.status in ('CONFIRMED', 'PENDING_PAYMENT') "
            + "and (:excludeId is null or r.id <> :excludeId)")
    long countHolds(@Param("slotId") Long slotId, @Param("excludeId") Long excludeId);

    boolean existsByMemberId(Long memberId);

    // Has this member a CONFIRMED booking at this facility that has already ended? (the right to write a review)
    @Query("select count(r) > 0 from Reservation r where r.member.id = :memberId and r.facility.id = :facilityId "
            + "and r.status = 'CONFIRMED' and r.endAt < :now")
    boolean existsConfirmedEnded(@Param("memberId") Long memberId, @Param("facilityId") Long facilityId, @Param("now") Instant now);

    @Query("select h.slot.id from Reservation r join r.hours h where r.facility.id = :facilityId and r.status in ('CONFIRMED', 'PENDING_PAYMENT') "
            + "and h.slot.startAt >= :from and h.slot.startAt < :to")
    Set<Long> bookedSlotIds(@Param("facilityId") Long facilityId, @Param("from") Instant from, @Param("to") Instant to);

    // Confirmed bookings inside [from, to) of one facility (used before accepting a block)
    @Query("select count(r) from Reservation r where r.facility.id = :facilityId and r.status in ('CONFIRMED', 'PENDING_PAYMENT') "
            + "and r.startAt < :to and r.endAt > :from")
    long countConfirmedOverlapping(@Param("facilityId") Long facilityId, @Param("from") Instant from, @Param("to") Instant to);

    List<Reservation> findByMemberIdOrderByStartAtDesc(Long memberId);

    // How many upcoming bookings a member holds, confirmed or awaiting payment (for the booking limit)
    long countByMemberIdAndStatusInAndStartAtAfter(Long memberId, java.util.Collection<ReservationStatus> statuses, Instant after);

    // Who holds which slot of a facility in the window: rows of [slot id, reservation], for confirmed and awaiting-payment bookings
    @Query("select h.slot.id, r from Reservation r join r.hours h where r.facility.id = :facilityId "
            + "and r.status in ('CONFIRMED', 'PENDING_PAYMENT') and h.slot.startAt >= :from and h.slot.startAt < :to")
    List<Object[]> holdsOfDay(@Param("facilityId") Long facilityId, @Param("from") Instant from, @Param("to") Instant to);

    // Unpaid bookings whose hold has run out (the expiry job releases their slots)
    @Query("select r.id from Reservation r where r.status = 'PENDING_PAYMENT' and r.expiresAt < :now")
    List<Long> overdueHoldIds(@Param("now") Instant now);

    // A member's confirmed bookings whose slot starts inside [from, to) (for the weekly, monthly and yearly limits).
    // excludeId is the booking being moved, so it does not count against itself.
    @Query("select count(r) from Reservation r where r.member.id = :memberId and r.status in ('CONFIRMED', 'PENDING_PAYMENT') "
            + "and r.startAt >= :from and r.startAt < :to and (:excludeId is null or r.id <> :excludeId)")
    long countConfirmedInWindow(@Param("memberId") Long memberId, @Param("from") Instant from, @Param("to") Instant to,
                                @Param("excludeId") Long excludeId);

    // Upcoming confirmed bookings of a facility (a facility with some cannot be switched off)
    @Query("select count(r) from Reservation r where r.facility.id = :facilityId and r.status in ('CONFIRMED', 'PENDING_PAYMENT') and r.startAt > :now")
    long countUpcomingConfirmed(@Param("facilityId") Long facilityId, @Param("now") Instant now);

    @Query("select r from Reservation r where (:status is null or r.status = :status) "
            + "and (:from is null or r.startAt >= :from) and (:to is null or r.startAt < :to) "
            + "order by r.startAt desc")
    Page<Reservation> search(@Param("status") ReservationStatus status, @Param("from") Instant from,
                             @Param("to") Instant to, Pageable pageable);

    // Every reservation that STARTS inside [from, to), with its facility (for the dashboard; the window is a few weeks, so this stays small)
    @Query("select r from Reservation r join fetch r.facility where r.startAt >= :from and r.startAt < :to")
    List<Reservation> startingBetween(@Param("from") Instant from, @Param("to") Instant to);

    long countByStatus(ReservationStatus status);
}

