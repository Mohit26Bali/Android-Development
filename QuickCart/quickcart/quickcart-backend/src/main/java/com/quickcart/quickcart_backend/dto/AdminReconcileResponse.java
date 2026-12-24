package com.quickcart.quickcart_backend.dto;

public record AdminReconcileResponse(
        Long orderId,
        Long paymentId,
        String paymentStatus,
        String orderStatus,
        String message
) {
}
