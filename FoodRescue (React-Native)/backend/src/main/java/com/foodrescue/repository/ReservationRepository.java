package com.foodrescue.repository;

import java.util.List;
import java.util.Optional;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import com.foodrescue.entity.Reservation;

public interface ReservationRepository extends JpaRepository<Reservation, Long> {

    // My reservations screen: newest first, donation loaded in the same query
    @Query("select r from Reservation r join fetch r.donation "
            + "where r.organisation.id = :organisationId order by r.reservedAt desc")
    List<Reservation> findByOrganisation(@Param("organisationId") Long organisationId);

    // Impact numbers: how many different organisations have collected food
    @Query("select count(distinct r.organisation.id) from Reservation r "
            + "where r.status = com.foodrescue.entity.ReservationStatus.COMPLETED")
    long countOrganisationsHelped();

    // Used when completing a donation: the active reservation of that donation
    @Query("select r from Reservation r join fetch r.donation "
            + "where r.donation.id = :donationId and r.status = com.foodrescue.entity.ReservationStatus.RESERVED")
    Optional<Reservation> findActiveByDonation(@Param("donationId") Long donationId);
}
