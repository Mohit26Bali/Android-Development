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

    // Plain words for the person who lost the race, never the internal status name
    private static String whyTaken(DonationStatus status) {
        return status == DonationStatus.COMPLETED ? "it has already been collected." : "it has already been reserved.";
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
