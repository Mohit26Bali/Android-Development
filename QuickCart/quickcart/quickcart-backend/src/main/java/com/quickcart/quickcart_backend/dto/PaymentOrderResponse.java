package com.quickcart.quickcart_backend.dto;

// Answer of POST /api/payments/orders/{orderId}.
// amount is in PAISE (Rs 2,599 is 259900). razorpayKeyId is the PUBLIC key.
public record PaymentOrderResponse(
        Long orderId,
        Long paymentId,
        String razorpayOrderId,
        String razorpayKeyId,
        long amount,
        String currency,
        int attemptNumber
) {
}
