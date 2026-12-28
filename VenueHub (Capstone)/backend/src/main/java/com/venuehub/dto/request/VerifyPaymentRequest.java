package com.venuehub.dto.request;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

/** What the checkout page sends after paying: the order, the payment, and the provider's signature that proves it. */
public record VerifyPaymentRequest(
        @NotBlank @Size(max = 60) String orderId,
        @NotBlank @Size(max = 60) String paymentId,
        @NotBlank @Size(max = 200) String signature) {
}
