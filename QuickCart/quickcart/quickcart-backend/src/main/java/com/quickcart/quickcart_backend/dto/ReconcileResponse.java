package com.quickcart.quickcart_backend.dto;

// The answer to "did my payment go through?"
// paid is true when Razorpay confirmed a payment and the order was settled
// just now. order is that order (CONFIRMED, or CANCELLED if it sold out).
public record ReconcileResponse(boolean paid, OrderResponse order) {
}
