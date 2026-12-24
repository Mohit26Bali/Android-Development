package com.quickcart.quickcart_backend.repository;

import com.quickcart.quickcart_backend.entity.Payment;
import jakarta.persistence.LockModeType;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import com.quickcart.quickcart_backend.entity.PaymentStatus;

import com.quickcart.quickcart_backend.entity.OrderStatus;

import java.util.Collection;
import java.util.List;
import java.util.Optional;

public interface PaymentRepository extends JpaRepository<Payment, Long> {

    Optional<Payment> findByRazorpayOrderId(String razorpayOrderId);

    boolean existsByRazorpayPaymentId(String razorpayPaymentId);

    // How many payment attempts this order has had so far
    long countByOrderId(Long orderId);

    List<Payment> findByOrderIdAndStatus(Long orderId, PaymentStatus status);

    // The newest payment attempt of an order that is still open (not paid yet)
    Optional<Payment> findFirstByOrderIdAndStatusOrderByAttemptNumberDesc(
            Long orderId, PaymentStatus status);

    // Every attempt, not yet verified, on this customer's unpaid orders.
    // Used to ask Razorpay whether any of them was actually paid.
    @Query("""
            select p from Payment p
            where p.order.user.email = :email
              and p.order.status in :orderStatuses
              and p.status <> com.quickcart.quickcart_backend.entity.PaymentStatus.VERIFIED
            order by p.createdAt desc
            """)
    List<Payment> findOpenAttemptsOfCustomer(
            @Param("email") String email,
            @Param("orderStatuses") Collection<OrderStatus> orderStatuses);

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("select p from Payment p where p.id = :id")
    Optional<Payment> findByIdForUpdate(@Param("id") Long id);

    // Locked while a payment is verified, so the app and the webhook cannot
    // confirm the same payment twice at the same moment
    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("select p from Payment p where p.razorpayOrderId = :id")
    Optional<Payment> findByRazorpayOrderIdForUpdate(@Param("id") String razorpayOrderId);
}
