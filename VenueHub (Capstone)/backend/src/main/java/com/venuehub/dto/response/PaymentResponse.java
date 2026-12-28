package com.venuehub.dto.response;

import com.venuehub.entity.Payment;
import com.venuehub.entity.PaymentStatus;
import com.venuehub.payment.PaymentGateway;

/**
 * What the app needs to take a payment. provider is "demo" (the app then calls the demo-pay endpoint) or "razorpay"
 * (the app opens payUrl, a page on this server, relative to the server's address). keyId is the provider's PUBLIC key,
 * never a secret. amountPaise is fixed by the server.
 */
public record PaymentResponse(Long id, Long reservationId, String provider, String orderId, long amountPaise,
                              String currency, String keyId, PaymentStatus status, String payUrl) {

    public static PaymentResponse from(Payment p, PaymentGateway gateway) {
        boolean hosted = "razorpay".equals(p.getProvider());
        return new PaymentResponse(p.getId(), p.getReservation().getId(), p.getProvider(), p.getProviderOrderId(),
                p.getAmountPaise(), "INR", gateway.publicKey(), p.getStatus(), hosted ? "/pay/" + p.getProviderOrderId() : null);
    }
}
