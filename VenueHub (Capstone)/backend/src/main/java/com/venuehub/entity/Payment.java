package com.venuehub.entity;

import java.time.Instant;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.FetchType;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.Table;

/**
 * The payment for one booking: one order at the payment provider, the amount, and where it stands.
 *
 * Money is whole paise (a long), never decimals, so rounding errors cannot happen. The amount is fixed when the order
 * is made and copied from the booking, so a later price change never alters what someone already owes or paid.
 * The provider's order id is unique, so the same order can never be confirmed against two payments.
 *
 * Linked to: Reservation (what it pays for), PaymentService (the only writer), PaymentGateway (the provider).
 */
@Entity
@Table(name = "payments")
public class Payment {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "reservation_id")
    private Reservation reservation;

    @Column(nullable = false, length = 20)
    private String provider;

    @Column(nullable = false, unique = true, length = 60)
    private String providerOrderId;

    @Column(length = 60)
    private String providerPaymentId;

    @Column(nullable = false)
    private long amountPaise;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 20)
    private PaymentStatus status;

    @Column(nullable = false)
    private Instant createdAt;

    private Instant paidAt;

    private Instant refundedAt;

    protected Payment() {
    }

    public Payment(Reservation reservation, String provider, String providerOrderId, long amountPaise) {
        this.reservation = reservation;
        this.provider = provider;
        this.providerOrderId = providerOrderId;
        this.amountPaise = amountPaise;
        this.status = PaymentStatus.CREATED;
        this.createdAt = Instant.now();
    }

    public void markPaid(String providerPaymentId) {
        this.status = PaymentStatus.PAID;
        this.providerPaymentId = providerPaymentId;
        this.paidAt = Instant.now();
    }

    public void markRefunded() {
        this.status = PaymentStatus.REFUNDED;
        this.refundedAt = Instant.now();
    }

    public Long getId() { return id; }
    public Reservation getReservation() { return reservation; }
    public String getProvider() { return provider; }
    public String getProviderOrderId() { return providerOrderId; }
    public String getProviderPaymentId() { return providerPaymentId; }
    public long getAmountPaise() { return amountPaise; }
    public PaymentStatus getStatus() { return status; }
}
