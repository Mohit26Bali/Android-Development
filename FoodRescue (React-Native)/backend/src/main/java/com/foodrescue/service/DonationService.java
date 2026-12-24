package com.foodrescue.service;

import java.time.LocalDateTime;
import java.util.List;

import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import com.foodrescue.dto.request.CreateDonationRequest;
import com.foodrescue.dto.request.UpdateDonationRequest;
import com.foodrescue.dto.response.DonationResponse;
import com.foodrescue.entity.AppUser;
import com.foodrescue.entity.Donation;
import com.foodrescue.entity.DonationCategory;
import com.foodrescue.entity.DonationStatus;
import com.foodrescue.entity.Reservation;
import com.foodrescue.entity.ReservationStatus;
import com.foodrescue.repository.AppUserRepository;
import com.foodrescue.repository.DonationRepository;
import com.foodrescue.repository.ReservationRepository;
import com.foodrescue.security.CurrentUser;

@Service
public class DonationService {

    private final DonationRepository donations;
    private final ReservationRepository reservations;
    private final AppUserRepository users;

    public DonationService(DonationRepository donations, ReservationRepository reservations,
                           AppUserRepository users) {
        this.donations = donations;
        this.reservations = reservations;
        this.users = users;
    }

    /** Discover screen: open donations, optionally for one category. */
    @Transactional(readOnly = true)
    public List<DonationResponse> listAvailable(DonationCategory category) {
        LocalDateTime now = LocalDateTime.now();
        List<Donation> found = category == null
                ? donations.findOpen(DonationStatus.AVAILABLE, now)
                : donations.findOpenByCategory(DonationStatus.AVAILABLE, now, category);
        return found.stream().map(DonationResponse::from).toList();
    }

    /** Every donation the given donor created, any status, newest first. */
    @Transactional(readOnly = true)
    public List<DonationResponse> listMine(Long donorId) {
        return donations.findByDonorIdOrderByCreatedAtDesc(donorId).stream()
                .map(DonationResponse::from)
                .toList();
    }

    /** Operator: reserved donations waiting to be marked as picked up. */
    @Transactional(readOnly = true)
    public List<DonationResponse> listReserved() {
        return donations.findByStatusOrderByAvailableUntilAsc(DonationStatus.RESERVED).stream()
                .map(DonationResponse::from)
                .toList();
    }

    @Transactional(readOnly = true)
    public DonationResponse get(Long id) {
        return DonationResponse.from(find(id));
    }

    /** The backend sets AVAILABLE; the donor name comes from the logged-in user. */
    @Transactional
    public DonationResponse create(CurrentUser current, CreateDonationRequest request) {
        AppUser donor = users.getReferenceById(current.id());
        Donation donation = donations.save(new Donation(donor, current.name(),
                request.title().trim(), request.category(), clean(request.description()),
                clean(request.allergenNote()), request.quantity(), request.unit().trim(),
                request.pickupLocation().trim(), request.availableUntil()));
        return DonationResponse.from(donation);
    }

    /**
     * Operator marks a reserved donation as picked up. Donation and reservation
     * change together in one transaction.
     */
    @Transactional
    public DonationResponse complete(Long id) {
        Donation donation = donations.findByIdForUpdate(id)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Donation not found"));
        if (donation.getStatus() != DonationStatus.RESERVED) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, donation.getStatus() == DonationStatus.AVAILABLE
                    ? "Nobody has reserved this donation yet, so it cannot be marked as collected."
                    : donation.getStatus() == DonationStatus.WITHDRAWN
                    ? "This donation was withdrawn by the donor."
                    : "This donation has already been marked as collected.");
        }
        Reservation active = reservations.findActiveByDonation(id)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.CONFLICT,
                        "This donation has no active reservation"));
        active.setStatus(ReservationStatus.COMPLETED);
        donation.setStatus(DonationStatus.COMPLETED);
        return DonationResponse.from(donation);
    }

    /** The donor corrects a donation that nobody has reserved yet. */
    @Transactional
    public DonationResponse update(Long id, CurrentUser current, UpdateDonationRequest request) {
        Donation donation = ownedAndAvailable(id, current, "changed");
        donation.update(request.title().trim(), clean(request.description()), clean(request.allergenNote()),
                request.quantity(), request.unit().trim(), request.pickupLocation().trim(), request.availableUntil());
        return DonationResponse.from(donation);
    }

    /** The donor takes a donation back. Only possible while it is still available. */
    @Transactional
    public DonationResponse withdraw(Long id, CurrentUser current) {
        Donation donation = ownedAndAvailable(id, current, "withdrawn");
        donation.setStatus(DonationStatus.WITHDRAWN);
        return DonationResponse.from(donation);
    }

    // Locks the row like reserve and complete do, so an edit never overlaps with someone reserving
    private Donation ownedAndAvailable(Long id, CurrentUser current, String action) {
        Donation donation = donations.findByIdForUpdate(id)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Donation not found"));
        if (!donation.getDonor().getId().equals(current.id())) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "You can only change your own donations");
        }
        if (donation.getStatus() != DonationStatus.AVAILABLE) {
            String why = switch (donation.getStatus()) {
                case RESERVED -> "it has already been reserved by an organisation";
                case COMPLETED -> "it has already been collected";
                default -> "it was withdrawn";
            };
            throw new ResponseStatusException(HttpStatus.CONFLICT,
                    "This donation cannot be " + action + " any more: " + why + ".");
        }
        return donation;
    }

    private Donation find(Long id) {
        return donations.findById(id)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Donation not found"));
    }

    // Blank optional text is stored as null
    private String clean(String text) {
        return text == null || text.isBlank() ? null : text.trim();
    }
}
