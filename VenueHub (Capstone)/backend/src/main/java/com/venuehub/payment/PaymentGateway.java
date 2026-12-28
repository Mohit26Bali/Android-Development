package com.venuehub.payment;

/**
 * What the rest of the app needs from a payment provider, and nothing more.
 *
 * Linked to: PaymentService (the only caller). Two implementations: DemoGateway (no real money) and RazorpayGateway.
 * Why an interface: the booking and payment logic must not know which provider is behind it, so the demo provider can
 * stand in during development and on demo day, and Razorpay can be switched on with settings alone.
 */
public interface PaymentGateway {

    /** "demo" or "razorpay". */
    String name();

    /** The public key the checkout page needs (never a secret). Empty for the demo provider. */
    String publicKey();

    /** Makes an order for this amount (in paise) and returns the provider's id for it. `receipt` is our own reference. */
    String createOrder(String receipt, long amountPaise);

    /** True if the payment really belongs to the order: the provider's signature checks out. */
    boolean verifySignature(String orderId, String paymentId, String signature);

    /** Gives the money back, in full. Throws if the provider refuses, so the caller can keep the booking. */
    void refund(String paymentId, long amountPaise);
}
