package com.venuehub.payment;

import java.util.UUID;

/**
 * A pretend payment provider: no money moves and no network is used.
 *
 * Linked to: PaymentConfig (chosen when app.payments.provider=demo, the default), PaymentService.
 * Why: the whole booking-and-payment journey (hold, pay, confirm, expire, refund) can be developed, tested and shown
 * without a gateway account. Payment is completed by the member's own call to the demo-pay endpoint, which only exists
 * for this provider, so it can never be used to skip paying when a real provider is on.
 */
public class DemoGateway implements PaymentGateway {

    @Override
    public String name() { return "demo"; }

    @Override
    public String publicKey() { return ""; }

    @Override
    public String createOrder(String receipt, long amountPaise) {
        return "demo_order_" + UUID.randomUUID().toString().replace("-", "").substring(0, 16);
    }

    /** The demo provider has no hosted checkout, so there is no signature to check. */
    @Override
    public boolean verifySignature(String orderId, String paymentId, String signature) { return false; }

    @Override
    public void refund(String paymentId, long amountPaise) {
        // nothing to give back: no real money was taken
    }
}
