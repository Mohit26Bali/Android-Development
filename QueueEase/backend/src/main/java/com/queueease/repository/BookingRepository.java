package com.queueease.repository;

import com.queueease.entity.Booking;
import java.util.List;
import org.springframework.data.jpa.repository.JpaRepository;

public interface BookingRepository extends JpaRepository<Booking, Long> {
    boolean existsByReference(String reference);
    /** A customer's bookings are matched by ACCOUNT, not by the contact number typed on the booking (they may book for family). */
    List<Booking> findByUserIdOrderBySlotStartTimeAsc(Long userId);
}
