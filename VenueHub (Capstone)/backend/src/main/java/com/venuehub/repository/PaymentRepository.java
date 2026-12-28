package com.venuehub.repository;

import java.util.List;
import java.util.Optional;

import org.springframework.data.jpa.repository.JpaRepository;

import com.venuehub.entity.Payment;
import com.venuehub.entity.PaymentStatus;

public interface PaymentRepository extends JpaRepository<Payment, Long> {

    Optional<Payment> findByProviderOrderId(String providerOrderId);

    // The open order of a booking (so asking to pay twice reuses it), and its paid payment (for a refund)
    Optional<Payment> findFirstByReservationIdAndStatus(Long reservationId, PaymentStatus status);

    List<Payment> findByReservationIdOrderByIdDesc(Long reservationId);
}
