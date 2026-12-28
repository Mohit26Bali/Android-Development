package com.venuehub.service;

import java.time.Instant;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Component;

import com.venuehub.repository.ReservationRepository;

/**
 * Every few seconds, releases the slots of bookings that were not paid in time.
 *
 * Linked to: PaymentService.expireOne (does the real work, one booking at a time, each in its own transaction so one
 * failure cannot stop the others). The first scheduled task in VenueHub. A hold that is overdue but not yet released
 * still keeps its slot; it is only freed here.
 */
@Component
public class PaymentExpiryJob {

    private static final Logger log = LoggerFactory.getLogger(PaymentExpiryJob.class);

    private final ReservationRepository reservations;
    private final PaymentService payments;

    public PaymentExpiryJob(ReservationRepository reservations, PaymentService payments) {
        this.reservations = reservations;
        this.payments = payments;
    }

    @Scheduled(fixedDelayString = "#{${app.payments.expiry-check-seconds} * 1000}", initialDelayString = "#{${app.payments.expiry-check-seconds} * 1000}")
    public void releaseOverdueHolds() {
        for (Long id : reservations.overdueHoldIds(Instant.now())) {
            try {
                payments.expireOne(id);
            } catch (RuntimeException e) {
                log.warn("Could not release booking {}: {}", id, e.getMessage());
            }
        }
    }
}
