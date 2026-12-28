package com.venuehub.service;

import java.time.Instant;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.context.ApplicationEventPublisher;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import com.venuehub.config.BookingProperties;
import com.venuehub.dto.response.PaymentResponse;
import com.venuehub.entity.Payment;
import com.venuehub.entity.PaymentStatus;
import com.venuehub.entity.Reservation;
import com.venuehub.entity.ReservationStatus;
import com.venuehub.payment.PaymentGateway;
import com.venuehub.payment.PaymentProperties;
import com.venuehub.repository.PaymentRepository;

import jakarta.persistence.EntityManager;
import jakarta.persistence.LockModeType;

/**
 * Everything about paying for a booking: opening an order, confirming a payment, refunding, and releasing a booking
 * whose hold ran out.
 *
 * Linked to: ReservationController (pay, demo-pay), PaymentController (verify), ReservationService (refund on cancel),
 * PaymentExpiryJob (release overdue holds), PaymentGateway (the provider).
 *
 * Safety: every change to a booking's money state first takes a database lock on THAT reservation row (a locking
 * read, so it sees the latest data). A payment arriving at the same moment as the expiry job or a cancel therefore runs
 * one after the other, and the second one finds the booking's real state. A payment that arrives for a booking that is
 * no longer waiting (released or cancelled) is refunded at once, so nobody pays for nothing.
 */
@Service
public class PaymentService {

    private static final Logger log = LoggerFactory.getLogger(PaymentService.class);

    private final PaymentRepository payments;
    private final EntityManager entityManager;
    private final PaymentGateway gateway;
    private final PaymentProperties settings;
    private final BookingProperties rules;
    private final ApplicationEventPublisher events;

    public PaymentService(PaymentRepository payments, EntityManager entityManager, PaymentGateway gateway,
                          PaymentProperties settings, BookingProperties rules, ApplicationEventPublisher events) {
        this.payments = payments;
        this.entityManager = entityManager;
        this.gateway = gateway;
        this.settings = settings;
        this.rules = rules;
        this.events = events;
    }

    /** Opens (or reuses) the order for the member's unpaid booking. Asking twice gives the same order. */
    @Transactional
    public PaymentResponse start(Long reservationId, Long memberId) {
        Reservation r = lockedOwned(reservationId, memberId);
        return PaymentResponse.from(openOrder(r), gateway);
    }

    /**
     * The member pays with the DEMO provider (no real money). Only exists while the demo provider is on, so it can never
     * be used to skip paying when a real provider is.
     */
    @Transactional
    public void demoPay(Long reservationId, Long memberId) {
        if (!"demo".equals(gateway.name())) {
            throw new ResponseStatusException(HttpStatus.NOT_FOUND, "Not found");
        }
        Reservation r = lockedOwned(reservationId, memberId);
        Payment p = openOrder(r);
        p.markPaid("demo_pay_" + p.getId());
        confirm(r, p);
    }

    /**
     * The checkout page reports a payment. Public endpoint: what protects it is the provider's signature, which only
     * someone who really paid can have. Repeating the call changes nothing.
     */
    @Transactional
    public void verify(String orderId, String paymentId, String signature) {
        Payment p = payments.findByProviderOrderId(orderId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Unknown order"));
        if (!gateway.verifySignature(orderId, paymentId, signature)) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "The payment could not be verified");
        }
        Reservation r = lock(p.getReservation().getId());
        entityManager.refresh(p);
        if (p.getStatus() != PaymentStatus.CREATED) return; // already handled
        p.markPaid(paymentId);
        if (r.getStatus() == ReservationStatus.PENDING_PAYMENT) {
            confirm(r, p);
        } else {
            // The booking was released or cancelled while the member was paying: give the money straight back. If the
            // provider refuses, the payment stays PAID against a booking that is not active: the money is on record (it is
            // NOT rolled back and lost), and the log says it needs a manual refund.
            try {
                gateway.refund(paymentId, p.getAmountPaise());
                p.markRefunded();
            } catch (RuntimeException e) {
                log.error("Payment {} arrived for booking {} which is no longer active, and the automatic refund failed: needs a manual refund",
                        p.getId(), r.getId());
            }
        }
    }

    /**
     * Gives back the money of a paid booking that is being cancelled. Called inside the cancelling transaction, so if the
     * provider refuses, the cancel is undone too and the booking stays as it was. Returns true if money was refunded.
     */
    @Transactional
    public boolean refundIfPaid(Reservation r) {
        return payments.findFirstByReservationIdAndStatus(r.getId(), PaymentStatus.PAID).map(p -> {
            gateway.refund(p.getProviderPaymentId(), p.getAmountPaise());
            p.markRefunded();
            return true;
        }).orElse(false);
    }

    /** Releases one booking whose hold ran out, unless it was paid or cancelled in the meantime. */
    @Transactional
    public void expireOne(Long reservationId) {
        Reservation r = lock(reservationId);
        if (r.getStatus() != ReservationStatus.PENDING_PAYMENT || r.getExpiresAt() == null
                || r.getExpiresAt().isAfter(Instant.now())) {
            return;
        }
        r.expire();
        events.publishEvent(new UserNotice(r.getMember().getId(), "Booking released",
                r.getFacility().getName() + ", " + BookingText.when(r, rules.zone())
                        + " was released because the payment was not completed in time."));
    }

    // ---- helpers

    private Payment openOrder(Reservation r) {
        if (r.getStatus() == ReservationStatus.CONFIRMED) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "This booking is already paid.");
        }
        if (r.getStatus() != ReservationStatus.PENDING_PAYMENT) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "This booking is no longer waiting for payment. Please book again.");
        }
        if (r.getExpiresAt() != null && !r.getExpiresAt().isAfter(Instant.now())) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "The time to pay has run out. Please book again.");
        }
        return payments.findFirstByReservationIdAndStatus(r.getId(), PaymentStatus.CREATED).orElseGet(() ->
                payments.save(new Payment(r, gateway.name(),
                        gateway.createOrder("VH-" + r.getId(), r.getAmountPaise()), r.getAmountPaise())));
    }

    private void confirm(Reservation r, Payment p) {
        r.markPaid();
        events.publishEvent(new UserNotice(r.getMember().getId(), "Booking confirmed",
                r.getFacility().getName() + ", " + BookingText.when(r, rules.zone()) + ". Payment of "
                        + BookingText.rupees(p.getAmountPaise()) + " received."));
    }

    // The member's own reservation (anyone else's looks like it does not exist), locked and read fresh.
    private Reservation lockedOwned(Long reservationId, Long memberId) {
        Reservation r = lock(reservationId);
        if (!r.getMember().getId().equals(memberId)) {
            throw new ResponseStatusException(HttpStatus.NOT_FOUND, "Reservation not found");
        }
        return r;
    }

    // A locking read of the reservation row: waits for anyone changing it, then sees the latest data.
    private Reservation lock(Long reservationId) {
        Reservation r = entityManager.find(Reservation.class, reservationId, LockModeType.PESSIMISTIC_WRITE);
        if (r == null) throw new ResponseStatusException(HttpStatus.NOT_FOUND, "Reservation not found");
        entityManager.refresh(r);
        return r;
    }
}
