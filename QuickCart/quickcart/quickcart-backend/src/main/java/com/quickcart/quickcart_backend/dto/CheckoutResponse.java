package com.quickcart.quickcart_backend.dto;

// What the app needs to open the payment screen.
// keyId is Razorpay's PUBLIC key. The secret never leaves the backend.
// attemptNumber is 1 for the first try, 2 for a retry of the same order.
public record CheckoutResponse(
        Long orderId,
        int attemptNumber,
        String razorpayOrderId,
        long amountPaise,
        String currency,
        String keyId
) {
}
