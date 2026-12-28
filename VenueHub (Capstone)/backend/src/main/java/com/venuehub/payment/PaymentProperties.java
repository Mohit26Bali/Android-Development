package com.venuehub.payment;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Component;

/**
 * The payment settings (see application.properties). Secrets come only from environment variables and are never
 * logged or sent to the app.
 *
 * Linked to: ReservationService (is payment on, how long is a hold), PaymentConfig (which gateway),
 * RazorpayGateway (the keys), PaymentExpiryJob (how often to look for overdue holds).
 */
@Component
public class PaymentProperties {

    private final boolean enabled;
    private final String provider;
    private final int holdSeconds;
    private final int expiryCheckSeconds;
    private final String razorpayKeyId;
    private final String razorpayKeySecret;

    public PaymentProperties(@Value("${app.payments.enabled}") boolean enabled,
                             @Value("${app.payments.provider}") String provider,
                             @Value("${app.payments.hold-seconds}") int holdSeconds,
                             @Value("${app.payments.expiry-check-seconds}") int expiryCheckSeconds,
                             @Value("${app.payments.razorpay.key-id:}") String razorpayKeyId,
                             @Value("${app.payments.razorpay.key-secret:}") String razorpayKeySecret) {
        this.enabled = enabled;
        this.provider = provider.trim().toLowerCase();
        this.holdSeconds = holdSeconds;
        this.expiryCheckSeconds = expiryCheckSeconds;
        this.razorpayKeyId = razorpayKeyId;
        this.razorpayKeySecret = razorpayKeySecret;
    }

    /** When false, every booking is confirmed straight away, whatever the price. */
    public boolean enabled() { return enabled; }
    /** "demo" (no real money, for development and the demo) or "razorpay" (Razorpay, test or live keys). */
    public String provider() { return provider; }
    /** How long an unpaid booking keeps its slot before it is released. */
    public int holdSeconds() { return holdSeconds; }
    public int expiryCheckSeconds() { return expiryCheckSeconds; }
    String razorpayKeyId() { return razorpayKeyId; }
    String razorpayKeySecret() { return razorpayKeySecret; }
}
