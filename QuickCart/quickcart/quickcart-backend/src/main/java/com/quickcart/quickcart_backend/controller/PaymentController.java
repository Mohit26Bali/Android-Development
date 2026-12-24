package com.quickcart.quickcart_backend.controller;

import com.quickcart.quickcart_backend.dto.AdminReconcileRequest;
import com.quickcart.quickcart_backend.dto.AdminReconcileResponse;
import com.quickcart.quickcart_backend.dto.CheckoutResponse;
import com.quickcart.quickcart_backend.dto.OrderResponse;
import com.quickcart.quickcart_backend.dto.PaymentFailedRequest;
import com.quickcart.quickcart_backend.dto.PaymentOrderResponse;
import com.quickcart.quickcart_backend.dto.PlaceOrderRequest;
import com.quickcart.quickcart_backend.dto.ReconcileResponse;
import com.quickcart.quickcart_backend.entity.OrderStatus;
import com.quickcart.quickcart_backend.dto.VerifyPaymentRequest;
import com.quickcart.quickcart_backend.service.PaymentService;

import jakarta.validation.Valid;

import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;

import java.util.Map;

// Online payment (Razorpay). Customers only, except the webhook, which
// Razorpay calls itself and which is protected by its own signature.
@RestController
@RequestMapping("/api/payments")
public class PaymentController {

    private final PaymentService paymentService;

    public PaymentController(PaymentService paymentService) {
        this.paymentService = paymentService;
    }

    // Step 1: create the unpaid order and the Razorpay payment for it
    @PostMapping("/checkout")
    public ResponseEntity<CheckoutResponse> checkout(
            @AuthenticationPrincipal Jwt jwt,
            @Valid @RequestBody(required = false) PlaceOrderRequest request) {

        // First settle anything the customer already paid but never reported
        // (own transaction), so they are never asked to pay twice
        ReconcileResponse settled = paymentService.reconcile(jwt.getSubject());
        if (settled.paid()) {
            boolean confirmed = settled.order().status() == OrderStatus.CONFIRMED;
            throw new ResponseStatusException(
                    HttpStatus.CONFLICT,
                    confirmed
                            ? "Your earlier payment was received. Order #"
                                    + settled.order().orderId() + " is confirmed."
                            : "Your earlier payment was received, but the order "
                                    + "could not be completed. It will be refunded.");
        }

        return ResponseEntity.status(HttpStatus.CREATED)
                .body(paymentService.checkout(jwt.getSubject(), request));
    }

    // Same as /checkout, for an order that already exists and awaits payment
    // (an unpaid or payment-failed order). The customer comes from the JWT.
    @PostMapping("/orders/{orderId}")
    public PaymentOrderResponse createPaymentOrder(
            @AuthenticationPrincipal Jwt jwt,
            @PathVariable Long orderId) {

        ReconcileResponse settled = paymentService.reconcile(jwt.getSubject());
        if (settled.paid()) {
            throw new ResponseStatusException(HttpStatus.CONFLICT,
                    "Your earlier payment was received. Check your orders.");
        }
        return paymentService.createPaymentOrder(jwt.getSubject(), orderId);
    }

    // Step 3: check the payment the customer made
    @PostMapping("/verify")
    public OrderResponse verify(
            @AuthenticationPrincipal Jwt jwt,
            @Valid @RequestBody VerifyPaymentRequest request) {

        PaymentService.VerifyResult result =
                paymentService.verify(jwt.getSubject(), request);

        if (!result.ok()) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST, result.message());
        }
        return result.order();
    }

    // ADMIN ONLY (see SecurityConfig): settle a payment that Razorpay captured
    // but QuickCart never recorded. Razorpay itself is asked, see PaymentService.
    @PostMapping("/admin/reconcile")
    public AdminReconcileResponse adminReconcile(
            @Valid @RequestBody AdminReconcileRequest request) {
        return paymentService.adminReconcile(
                request.paymentId(), request.razorpayPaymentId());
    }

    // "Did my payment go through?" Asks Razorpay and settles the order if so
    @PostMapping("/reconcile")
    public ReconcileResponse reconcile(@AuthenticationPrincipal Jwt jwt) {
        return paymentService.reconcile(jwt.getSubject());
    }

    // The customer cancelled, or the payment failed
    @PostMapping("/failed")
    public Map<String, String> failed(
            @AuthenticationPrincipal Jwt jwt,
            @Valid @RequestBody PaymentFailedRequest request) {

        paymentService.reportFailed(jwt.getSubject(), request);
        return Map.of("status", "recorded");
    }

    // Razorpay tells us about a payment directly (no login: the signature
    // in the header proves it really came from Razorpay)
    @PostMapping("/webhook")
    public ResponseEntity<Void> webhook(
            @RequestBody String rawBody,
            @RequestHeader(value = "X-Razorpay-Signature", required = false)
            String signature) {

        return paymentService.handleWebhook(rawBody, signature)
                ? ResponseEntity.ok().build()
                : ResponseEntity.status(HttpStatus.BAD_REQUEST).build();
    }
}
