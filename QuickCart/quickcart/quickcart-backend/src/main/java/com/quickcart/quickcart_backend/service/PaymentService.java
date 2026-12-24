package com.quickcart.quickcart_backend.service;

import com.quickcart.quickcart_backend.dto.AdminReconcileResponse;
import com.quickcart.quickcart_backend.dto.CheckoutResponse;
import com.quickcart.quickcart_backend.dto.OrderResponse;
import com.quickcart.quickcart_backend.dto.PaymentFailedRequest;
import com.quickcart.quickcart_backend.dto.PaymentOrderResponse;
import com.quickcart.quickcart_backend.dto.PlaceOrderRequest;
import com.quickcart.quickcart_backend.dto.ReconcileResponse;
import com.quickcart.quickcart_backend.dto.VerifyPaymentRequest;
import com.quickcart.quickcart_backend.entity.Order;
import com.quickcart.quickcart_backend.entity.OrderStatus;
import com.quickcart.quickcart_backend.entity.Payment;
import com.quickcart.quickcart_backend.entity.PaymentStatus;
import com.quickcart.quickcart_backend.repository.PaymentRepository;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Isolation;
import org.springframework.transaction.annotation.Propagation;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import tools.jackson.databind.JsonNode;
import tools.jackson.databind.json.JsonMapper;

import java.util.List;

// Online payment with Razorpay.
// The phone is never trusted to say "paid": only a signature that we check
// here (or Razorpay's own webhook) can confirm an order.
@Service
@Transactional(isolation = Isolation.READ_COMMITTED)
public class PaymentService {

    private static final Logger log = LoggerFactory.getLogger(PaymentService.class);

    private final OrderService orderService;
    private final PaymentAttemptService attempts;
    private final PaymentRepository paymentRepository;
    private final RazorpayGateway gateway;
    private final JsonMapper json = JsonMapper.builder().build();

    public PaymentService(OrderService orderService,
                          PaymentAttemptService attempts,
                          PaymentRepository paymentRepository,
                          RazorpayGateway gateway) {
        this.orderService = orderService;
        this.attempts = attempts;
        this.paymentRepository = paymentRepository;
        this.gateway = gateway;
    }

    // The outcome of checking a payment
    public record VerifyResult(boolean ok, String message, OrderResponse order) {
    }

    // STEP 1: the customer taps "Pay online". The database work is done by
    // PaymentAttemptService in short transactions; Razorpay is called in
    // between, with no transaction (and so no database lock) open.
    @Transactional(propagation = Propagation.NOT_SUPPORTED)
    public CheckoutResponse checkout(String email, PlaceOrderRequest request) {
        requireConfigured();
        PaymentOrderResponse p = startPayment(attempts.reserve(email, request));
        return new CheckoutResponse(p.orderId(), p.attemptNumber(),
                p.razorpayOrderId(), p.amount(), p.currency(), p.razorpayKeyId());
    }

    // Same thing for an order that already exists and awaits payment
    @Transactional(propagation = Propagation.NOT_SUPPORTED)
    public PaymentOrderResponse createPaymentOrder(String email, Long orderId) {
        requireConfigured();
        return startPayment(attempts.reserveForOrder(email, orderId));
    }

    private void requireConfigured() {
        if (!gateway.isConfigured()) {
            throw new ResponseStatusException(HttpStatus.SERVICE_UNAVAILABLE,
                    "Online payments are not set up yet");
        }
    }

    private PaymentOrderResponse startPayment(PaymentAttemptService.Reservation r) {

        if (!r.requiresRazorpayCreation()) {
            return new PaymentOrderResponse(r.orderId(), r.paymentId(),
                    r.razorpayOrderId(), gateway.keyId(), r.amountPaise(),
                    "INR", r.attemptNumber());
        }

        // If this throws, the attempt stays INITIATING. Razorpay may have
        // made the order even though we never heard back, so we do not mark
        // it failed here; it is closed as stale on the next try.
        String razorpayOrderId = gateway.createOrder(
                r.amountPaise(), "qc_order_" + r.orderId() + "_" + r.attemptNumber());

        attempts.complete(r.paymentId(), razorpayOrderId);

        return new PaymentOrderResponse(r.orderId(), r.paymentId(),
                razorpayOrderId, gateway.keyId(), r.amountPaise(),
                "INR", r.attemptNumber());
    }

    // STEP 3: the app reports what Razorpay gave it. We check the signature.
    public VerifyResult verify(String email, VerifyPaymentRequest request) {

        Payment payment = paymentRepository
                .findByRazorpayOrderIdForUpdate(request.razorpayOrderId())
                // someone else's payment gets the same answer as a missing one
                .filter(p -> p.getOrder().getUser().getEmail().equals(email))
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND, "Payment not found"));

        Long orderId = payment.getOrder().getId();

        // Already verified (the app retried, or the webhook came first)
        if (payment.getStatus() == PaymentStatus.VERIFIED) {
            return new VerifyResult(true, "Payment already confirmed",
                    orderService.getOrder(email, orderId));
        }

        if (!gateway.verifyPaymentSignature(
                request.razorpayOrderId(),
                request.razorpayPaymentId(),
                request.razorpaySignature())) {

            markFailed(payment, "The payment signature did not match");
            return new VerifyResult(false,
                    "Payment could not be verified", null);
        }

        // The signature proves the ids came from Razorpay. Now ask Razorpay
        // itself: is this payment really captured, for the right amount?
        long expectedPaise = payment.getAmount().movePointRight(2)
                .setScale(0, java.math.RoundingMode.HALF_UP).longValue();

        boolean captured = gateway.fetchOrderPayments(request.razorpayOrderId())
                .stream()
                .anyMatch(p -> p.id().equals(request.razorpayPaymentId())
                        && "captured".equals(p.status())
                        && p.amountPaise() == expectedPaise
                        && "INR".equals(p.currency()));

        if (!captured) {
            // Not marked failed: the money may still arrive (or be captured
            // a moment later). "Check status" or the webhook can settle it.
            return new VerifyResult(false,
                    "Razorpay has not confirmed this payment yet", null);
        }

        markPaid(payment, request.razorpayPaymentId());

        return new VerifyResult(true, "Payment confirmed",
                orderService.getOrder(email, orderId));
    }

    // RECONCILE: "did my payment go through?"
    // The app may have closed after the customer paid, and Razorpay's webhook
    // cannot reach a computer at home. So we ask Razorpay itself. If it says a
    // payment of exactly the right amount was captured for one of this
    // customer's unpaid orders, that order is settled now. Only Razorpay's
    // answer counts: nothing the app says is trusted here.
    public ReconcileResponse reconcile(String email) {

        List<Payment> open = paymentRepository.findOpenAttemptsOfCustomer(
                email,
                List.of(OrderStatus.PENDING_PAYMENT, OrderStatus.PAYMENT_FAILED));

        for (Payment attempt : open) {

            long expectedPaise = attempt.getAmount().movePointRight(2)
                    .setScale(0, java.math.RoundingMode.HALF_UP).longValue();

            for (RazorpayGateway.GatewayPayment real
                    : gateway.fetchOrderPayments(attempt.getRazorpayOrderId())) {

                if (!"captured".equals(real.status())
                        || real.amountPaise() != expectedPaise
                        || !"INR".equals(real.currency())) {
                    continue;
                }

                // Lock it, so the app, the webhook and this check cannot all
                // settle the same payment at once
                Payment locked = paymentRepository
                        .findByRazorpayOrderIdForUpdate(attempt.getRazorpayOrderId())
                        .orElse(attempt);

                if (locked.getStatus() != PaymentStatus.VERIFIED) {
                    markPaid(locked, real.id());
                    return new ReconcileResponse(true,
                            orderService.getOrder(email, locked.getOrder().getId()));
                }
            }
        }

        return new ReconcileResponse(false, null);
    }

    // ADMIN: a payment is in Razorpay's dashboard but QuickCart never recorded
    // it (the app died, the phone was off, no webhook reached us). The admin
    // names OUR payment record and Razorpay's payment id. Nothing the admin
    // types is trusted: Razorpay is asked, and only a payment that is captured,
    // for this order, of the exact amount, in INR, settles the order. Safe to
    // repeat: an already settled payment changes nothing.
    public AdminReconcileResponse adminReconcile(Long paymentId, String razorpayPaymentId) {

        Payment found = paymentRepository.findById(paymentId)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND, "Payment record not found"));

        if (found.getRazorpayOrderId() == null) {
            throw new ResponseStatusException(HttpStatus.CONFLICT,
                    "This payment attempt never got a Razorpay order");
        }

        // Lock it, so this cannot race with the app or the webhook
        Payment payment = paymentRepository
                .findByRazorpayOrderIdForUpdate(found.getRazorpayOrderId())
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND, "Payment record not found"));

        if (payment.getStatus() == PaymentStatus.VERIFIED) {
            return new AdminReconcileResponse(payment.getOrder().getId(),
                    payment.getId(), payment.getStatus().name(),
                    payment.getOrder().getStatus().name(),
                    "Already reconciled. Nothing changed.");
        }

        // The same Razorpay payment must never settle two records
        if (paymentRepository.existsByRazorpayPaymentId(razorpayPaymentId)) {
            throw new ResponseStatusException(HttpStatus.CONFLICT,
                    "This Razorpay payment is already recorded on another payment");
        }

        long expectedPaise = payment.getAmount().movePointRight(2)
                .setScale(0, java.math.RoundingMode.HALF_UP).longValue();

        RazorpayGateway.GatewayPayment real = gateway
                .fetchOrderPayments(payment.getRazorpayOrderId()).stream()
                .filter(p -> p.id().equals(razorpayPaymentId))
                .findFirst()
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.CONFLICT,
                        "Razorpay has no such payment for this order"));

        if (!"captured".equals(real.status())) {
            throw new ResponseStatusException(HttpStatus.CONFLICT,
                    "Razorpay payment has not been captured");
        }
        if (real.amountPaise() != expectedPaise || !"INR".equals(real.currency())) {
            throw new ResponseStatusException(HttpStatus.CONFLICT,
                    "Razorpay payment amount or currency does not match this order");
        }

        markPaid(payment, razorpayPaymentId);

        return new AdminReconcileResponse(payment.getOrder().getId(),
                payment.getId(), payment.getStatus().name(),
                payment.getOrder().getStatus().name(),
                "Captured Razorpay payment reconciled");
    }

    // The customer closed the payment screen, or the payment failed
    public void reportFailed(String email, PaymentFailedRequest request) {

        Payment payment = paymentRepository
                .findByRazorpayOrderIdForUpdate(request.razorpayOrderId())
                .filter(p -> p.getOrder().getUser().getEmail().equals(email))
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND, "Payment not found"));

        // A payment that already succeeded is never turned into a failure
        if (payment.getStatus() == PaymentStatus.CREATED) {
            markFailed(payment, request.reason() == null || request.reason().isBlank()
                    ? "Payment cancelled" : request.reason());
        }
    }

    // Razorpay tells our server directly. Safe to receive twice.
    public boolean handleWebhook(String rawBody, String signature) {

        if (!gateway.verifyWebhookSignature(rawBody, signature)) {
            return false;
        }

        try {
            JsonNode root = json.readTree(rawBody);
            String event = root.path("event").asString("");
            JsonNode entity = root.path("payload").path("payment").path("entity");
            String razorpayOrderId = entity.path("order_id").asString("");
            String razorpayPaymentId = entity.path("id").asString("");

            Payment payment = razorpayOrderId.isBlank() ? null
                    : paymentRepository
                            .findByRazorpayOrderIdForUpdate(razorpayOrderId)
                            .orElse(null);

            if (payment == null) {
                log.info("Webhook for an unknown payment: ignored");
                return true;
            }

            if ((event.equals("payment.captured") || event.equals("order.paid"))
                    && payment.getStatus() != PaymentStatus.VERIFIED) {
                markPaid(payment, razorpayPaymentId);

            } else if (event.equals("payment.failed")
                    && payment.getStatus() == PaymentStatus.CREATED) {
                markFailed(payment, entity.path("error_description")
                        .asString("Payment failed"));
            }
        } catch (Exception e) {
            // A bad body from a correctly signed call: acknowledge, do nothing
            log.warn("Could not read a webhook body: {}", e.getClass().getSimpleName());
        }
        return true;
    }

    private void markPaid(Payment payment, String razorpayPaymentId) {
        payment.setRazorpayPaymentId(razorpayPaymentId == null || razorpayPaymentId.isBlank()
                ? null : razorpayPaymentId);
        payment.setStatus(PaymentStatus.VERIFIED);
        payment.setFailureReason(null);

        // Was this order already paid by another attempt? (a second window
        // was open, and both were paid)
        OrderStatus before = payment.getOrder().getStatus();
        boolean alreadyPaid = !before.isUnpaid() && before != OrderStatus.CANCELLED;

        Long orderId = payment.getOrder().getId();
        orderService.confirmPaidOrder(orderId);

        if (alreadyPaid) {
            payment.setFailureReason(
                    "Duplicate payment: this order was already paid, refund needed");
        } else if (payment.getOrder().getStatus() == OrderStatus.CANCELLED) {
            // Paid, but the stock ran out (or the order was cancelled) meanwhile
            payment.setFailureReason(
                    "Paid, but the order could not be completed: refund needed");
        }
    }

    private void markFailed(Payment payment, String reason) {
        payment.setStatus(PaymentStatus.FAILED);
        payment.setFailureReason(reason);

        Order order = payment.getOrder();
        if (order.getStatus() == OrderStatus.PENDING_PAYMENT) {
            order.setStatus(OrderStatus.PAYMENT_FAILED);
        }
    }
}
