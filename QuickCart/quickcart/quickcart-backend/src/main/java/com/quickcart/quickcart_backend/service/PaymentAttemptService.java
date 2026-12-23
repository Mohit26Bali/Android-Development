package com.quickcart.quickcart_backend.service;

import com.quickcart.quickcart_backend.dto.PlaceOrderRequest;
import com.quickcart.quickcart_backend.entity.Order;
import com.quickcart.quickcart_backend.entity.OrderStatus;
import com.quickcart.quickcart_backend.repository.OrderRepository;
import com.quickcart.quickcart_backend.entity.Payment;
import com.quickcart.quickcart_backend.entity.PaymentStatus;
import com.quickcart.quickcart_backend.repository.PaymentRepository;

import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Isolation;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.math.BigDecimal;
import java.time.LocalDateTime;

// The database half of starting a payment. Each method is its own short
// transaction, so PaymentService can call Razorpay BETWEEN them with no
// database lock held:
//   1. reserve  (commit, locks released)
//   2. PaymentService asks Razorpay for an order   (network, no lock)
//   3. complete (save the Razorpay order id)
@Service
@Transactional(isolation = Isolation.READ_COMMITTED)
public class PaymentAttemptService {

    // An attempt stuck in INITIATING longer than this is given up on
    // (the server restarted, or Razorpay never answered)
    private static final long STALE_AFTER_SECONDS = 60;

    private final OrderService orderService;
    private final PaymentRepository paymentRepository;
    private final OrderRepository orderRepository;

    public PaymentAttemptService(OrderService orderService,
                                 PaymentRepository paymentRepository,
                                 OrderRepository orderRepository) {
        this.orderService = orderService;
        this.paymentRepository = paymentRepository;
        this.orderRepository = orderRepository;
    }

    // What the coordinator needs to carry on
    public record Reservation(Long orderId, Long paymentId, BigDecimal amount,
                              long amountPaise, int attemptNumber,
                              String razorpayOrderId,
                              boolean requiresRazorpayCreation) {
    }

    // STEP 1: create/reuse the unpaid order and reserve an attempt
    public Reservation reserve(String email, PlaceOrderRequest request) {

        Order order = orderService.createPendingOrder(email, request);
        return reserveFor(order);
    }

    // Same, for an order that already exists and is waiting for payment
    // (POST /api/payments/orders/{orderId}). Only the customer who owns it.
    public Reservation reserveForOrder(String email, Long orderId) {

        Order order = orderRepository.findByIdForUpdate(orderId)
                .filter(o -> o.getUser().getEmail().equals(email))
                // someone else's order gets the same answer as a missing one
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND, "Order not found"));

        if (!order.getStatus().isUnpaid()) {
            throw new ResponseStatusException(HttpStatus.CONFLICT,
                    "This order is not eligible for payment");
        }
        if (order.getTotalAmount() == null
                || order.getTotalAmount().compareTo(BigDecimal.ZERO) <= 0) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST,
                    "Invalid order amount");
        }
        // A failed order is opened again for the retry
        order.setStatus(OrderStatus.PENDING_PAYMENT);
        return reserveFor(order);
    }

    private Reservation reserveFor(Order order) {

        long amountPaise = order.getTotalAmount().movePointRight(2)
                .setScale(0, java.math.RoundingMode.HALF_UP).longValueExact();

        // Another request is creating the Razorpay order right now?
        for (Payment p : paymentRepository.findByOrderIdAndStatus(
                order.getId(), PaymentStatus.INITIATING)) {

            boolean stale = p.getCreatedAt().plusSeconds(STALE_AFTER_SECONDS)
                    .isBefore(LocalDateTime.now());

            if (!stale) {
                throw new ResponseStatusException(HttpStatus.CONFLICT,
                        "A payment is already being started. Try again in a moment.");
            }
            // Recovery: nobody can pay an attempt that has no Razorpay order
            p.setStatus(PaymentStatus.FAILED);
            p.setFailureReason("Razorpay order creation did not finish");
        }

        // A payment that was started and not finished is simply offered again
        Payment active = paymentRepository
                .findFirstByOrderIdAndStatusOrderByAttemptNumberDesc(
                        order.getId(), PaymentStatus.CREATED)
                .filter(p -> p.getAmount().compareTo(order.getTotalAmount()) == 0)
                .orElse(null);

        if (active != null) {
            return new Reservation(order.getId(), active.getId(),
                    active.getAmount(), amountPaise, active.getAttemptNumber(),
                    active.getRazorpayOrderId(), false);
        }

        // Earlier attempts that were never paid are closed. If the customer
        // still pays one of them, the payment is accepted all the same
        // (see PaymentService.markPaid), so no money is ever ignored.
        for (Payment earlier : paymentRepository
                .findByOrderIdAndStatus(order.getId(), PaymentStatus.CREATED)) {
            earlier.setStatus(PaymentStatus.FAILED);
            earlier.setFailureReason("Replaced by a newer payment attempt");
        }

        int attempt = (int) paymentRepository.countByOrderId(order.getId()) + 1;

        Payment payment = new Payment();
        payment.setOrder(order);
        payment.setAttemptNumber(attempt);
        payment.setAmount(order.getTotalAmount());
        payment.setStatus(PaymentStatus.INITIATING);
        payment = paymentRepository.save(payment);

        return new Reservation(order.getId(), payment.getId(),
                order.getTotalAmount(), amountPaise, attempt, null, true);
    }

    // STEP 3: Razorpay answered, keep its order id
    public void complete(Long paymentId, String razorpayOrderId) {

        Payment payment = paymentRepository.findByIdForUpdate(paymentId)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND, "Payment attempt not found"));

        if (payment.getStatus() != PaymentStatus.INITIATING) {
            throw new ResponseStatusException(HttpStatus.CONFLICT,
                    "This payment attempt was closed. Please try again.");
        }

        payment.setRazorpayOrderId(razorpayOrderId);
        payment.setStatus(PaymentStatus.CREATED);
    }
}
