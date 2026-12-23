package com.quickcart.quickcart_backend.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

// Sent when the customer cancels or the payment fails on the phone
public record PaymentFailedRequest(
        @NotBlank @Size(max = 64) String razorpayOrderId,
        @Size(max = 300) String reason
) {
}
