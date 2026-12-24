package com.quickcart.quickcart_backend.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;

// An admin found, in Razorpay's dashboard, a payment that QuickCart never
// recorded. paymentId is OUR payment record; razorpayPaymentId is Razorpay's.
public record AdminReconcileRequest(
        @NotNull Long paymentId,
        @NotBlank @Pattern(regexp = "pay_[A-Za-z0-9]{6,40}") String razorpayPaymentId
) {
}
