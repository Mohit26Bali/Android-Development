package com.avenir.service;

import com.avenir.dto.NotificationListResponse;
import com.avenir.dto.NotificationResponse;
import com.avenir.entity.Customer;
import com.avenir.entity.Notification;
import com.avenir.repository.NotificationRepository;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

/**
 * Creates and reads notifications. send() joins the caller's transaction, so a
 * notification exists only if the money movement it describes really happened.
 */
@Service
public class NotificationService {

    private final NotificationRepository notifications;

    public NotificationService(NotificationRepository notifications) {
        this.notifications = notifications;
    }

    @Transactional
    public void send(Customer customer, Notification.Type type, String title, String message) {
        notifications.save(new Notification(customer, type, title, message));
    }

    @Transactional(readOnly = true)
    public NotificationListResponse list(String email) {
        return new NotificationListResponse(
                notifications.countByCustomerEmailAndIsReadFalse(email),
                notifications.findTop50ByCustomerEmailOrderByCreatedAtDesc(email).stream()
                        .map(NotificationResponse::from).toList());
    }

    @Transactional
    public void markRead(String email, Long id) {
        notifications.findByNotificationIdAndCustomerEmail(id, email)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Notification not found"))
                .markRead();
    }

    @Transactional
    public void markAllRead(String email) {
        notifications.markAllRead(email);
    }
}
