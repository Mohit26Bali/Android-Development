package com.foodrescue.service;

import java.time.LocalDateTime;
import java.util.List;

import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import com.foodrescue.dto.request.ReserveRequest;
import com.foodrescue.dto.response.ReservationResponse;
import com.foodrescue.entity.Donation;
import com.foodrescue.entity.DonationStatus;
import com.foodrescue.entity.Organisation;
import com.foodrescue.entity.Reservation;
import com.foodrescue.entity.ReservationStatus;
import com.foodrescue.repository.DonationRepository;
import com.foodrescue.repository.OrganisationRepository;
import com.foodrescue.repository.ReservationRepository;

@Service
public class ReservationService {

    private final DonationRepository donations;
    private final OrganisationRepository organisations;
    private final ReservationRepository reservations;

    public ReservationService(DonationRepository donations, OrganisationRepository organisations,
                              ReservationRepository reservations) {
        this.donations = donations;
        this.organisations = organisations;
        this.reservations = reservations;
    }

    /**
     * Reserves a donation for an organisation. The donation row is locked first, so two
     * organisations reserving at the same moment are handled one after the other:
     * the second one sees RESERVED and gets 409.
     */
    @Transactional
    public ReservationResponse reserve(Long donationId, Long organisationId, ReserveRequest request) {
        Organisation organisation = activeOrganisation(organisationId);
        Donation donation = donations.findByIdForUpdate(donationId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Donation not found"));

        if (donation.getStatus() != DonationStatus.AVAILABLE) {
            throw new ResponseStatusException(HttpStatus.CONFLICT,
                    "This donation is no longer available: " + whyTaken(donation.getStatus()));
        }
        if (!donation.getAvailableUntil().isAfter(LocalDateTime.now())) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "The pickup window for this donation has ended");
        }

        String note = request == null || request.pickupNote() == null || request.pickupNote().isBlank()
                ? null : request.pickupNote().trim();
        Reservation reservation = reservations.save(new Reservation(donation, organisation, note));
        donation.setStatus(DonationStatus.RESERVED);
        return ReservationResponse.from(reservation);
    }

    /**
     * The organisation gives a reservation back (it cannot collect after all). The donation goes back
     * to AVAILABLE so another organisation can reserve it. Only the organisation that holds the
     * reservation can cancel it, and only until the food has been collected.
     */
    @Transactional
    public ReservationResponse cancel(Long reservationId, Long organisationId) {
        activeOrganisation(organisationId);
        Reservation reservation = reservations.findById(reservationId)
                .filter(r -> r.getOrganisation().getId().equals(organisationId))
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Reservation not found"));
        // Lock the donation like reserve and complete do, so the three actions never overlap
        Donation donation = donations.findByIdForUpdate(reservation.getDonation().getId())
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Donation not found"));
        if (reservation.getStatus() == ReservationStatus.COMPLETED) {
            throw new ResponseStatusException(HttpStatus.CONFLICT,
                    "This food has already been collected, so the reservation cannot be cancelled.");
        }
        if (reservation.getStatus() == ReservationStatus.CANCELLED) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "This reservation has already been cancelled.");
        }
        reservation.setStatus(ReservationStatus.CANCELLED);
        donation.setStatus(DonationStatus.AVAILABLE);
        return ReservationResponse.from(reservation);
    }

    // Plain words for the person who lost the race, never the internal status name
    private static String whyTaken(DonationStatus status) {
        return switch (status) {
            case COMPLETED -> "it has already been collected.";
            case WITHDRAWN -> "the donor has withdrawn it.";
            default -> "it has already been reserved.";
        };
    }

    /** My reservations screen: this organisation's reservations, newest first. */
    @Transactional(readOnly = true)
    public List<ReservationResponse> listForOrganisation(Long organisationId) {
        activeOrganisation(organisationId);
        return reservations.findByOrganisation(organisationId).stream()
                .map(ReservationResponse::from)
                .toList();
    }

    private Organisation activeOrganisation(Long organisationId) {
        if (organisationId == null) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "This account has no organisation");
        }
        Organisation organisation = organisations.findById(organisationId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Organisation not found"));
        if (!organisation.isActive()) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "This organisation is not active");
        }
        return organisation;
    }
}
