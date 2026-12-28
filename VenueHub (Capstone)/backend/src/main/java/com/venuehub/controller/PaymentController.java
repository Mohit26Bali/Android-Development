package com.venuehub.controller;

import java.util.Map;

import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import com.venuehub.dto.request.VerifyPaymentRequest;
import com.venuehub.service.PaymentService;

import jakarta.validation.Valid;

/**
 * The one public payment endpoint: the checkout page reports a finished payment here. It needs no login because the page
 * has none; the provider's signature is what proves the payment is real (see PaymentService.verify).
 */
@RestController
@RequestMapping("/api/v1/payments")
public class PaymentController {

    private final PaymentService payments;

    public PaymentController(PaymentService payments) {
        this.payments = payments;
    }

    @PostMapping("/verify")
    public Map<String, String> verify(@Valid @RequestBody VerifyPaymentRequest request) {
        payments.verify(request.orderId(), request.paymentId(), request.signature());
        return Map.of("status", "PAID");
    }
}
