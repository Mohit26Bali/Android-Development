package com.avenir.repository;

import com.avenir.entity.Notification;
import java.util.List;
import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface NotificationRepository extends JpaRepository<Notification, Long> {

    // Newest first, at most the latest 50
    List<Notification> findTop50ByCustomerEmailOrderByCreatedAtDesc(String email);

    Optional<Notification> findByNotificationIdAndCustomerEmail(Long id, String email);

    long countByCustomerEmailAndIsReadFalse(String email);

    @Modifying
    @Query("update Notification n set n.isRead = true where n.customer.email = :email and n.isRead = false")
    int markAllRead(@Param("email") String email);
}
