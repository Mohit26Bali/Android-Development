package com.foodrescue.service;

import java.time.LocalDateTime;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.foodrescue.dto.response.StatsResponse;
import com.foodrescue.entity.DonationStatus;
import com.foodrescue.repository.DonationRepository;
import com.foodrescue.repository.ReservationRepository;

@Service
public class StatsService {

    private final DonationRepository donations;
    private final ReservationRepository reservations;

    public StatsService(DonationRepository donations, ReservationRepository reservations) {
        this.donations = donations;
        this.reservations = reservations;
    }

    /** Rescued = donations that were collected. Available now = open and not past their pickup time. */
    @Transactional(readOnly = true)
    public StatsResponse impact() {
        return new StatsResponse(
                donations.countByStatus(DonationStatus.COMPLETED),
                reservations.countOrganisationsHelped(),
                donations.countOpen(DonationStatus.AVAILABLE, LocalDateTime.now()));
    }
}
