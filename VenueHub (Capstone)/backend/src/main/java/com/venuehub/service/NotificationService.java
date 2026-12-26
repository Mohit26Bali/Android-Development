package com.venuehub.service;

import java.util.List;

import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Propagation;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import com.venuehub.dto.response.NotificationResponse;
import com.venuehub.entity.DeviceToken;
import com.venuehub.entity.Notification;
import com.venuehub.repository.DeviceTokenRepository;
import com.venuehub.repository.NotificationRepository;

@Service
public class NotificationService {

    private final NotificationRepository notifications;
    private final DeviceTokenRepository devices;
    private final PushSender push;

    public NotificationService(NotificationRepository notifications, DeviceTokenRepository devices, PushSender push) {
        this.notifications = notifications;
        this.devices = devices;
        this.push = push;
    }

    /** Keeps the message in the user's list, then pushes it to their phones. Runs after the booking has committed. */
    @Transactional(propagation = Propagation.REQUIRES_NEW)
    public void send(Long userId, String title, String body) {
        notifications.save(new Notification(userId, title, body));
        List<String> tokens = devices.findByUserId(userId).stream().map(DeviceToken::getToken).toList();
        push.send(tokens, title, body);
    }

    @Transactional(readOnly = true)
    public List<NotificationResponse> mine(Long userId) {
        return notifications.findTop50ByUserIdOrderByCreatedAtDesc(userId).stream().map(NotificationResponse::from).toList();
    }

    @Transactional(readOnly = true)
    public long unreadCount(Long userId) {
        return notifications.countByUserIdAndReadAtIsNull(userId);
    }

    @Transactional
    public NotificationResponse markRead(Long id, Long userId) {
        Notification n = notifications.findByIdAndUserId(id, userId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Notification not found"));
        n.markRead();
        return NotificationResponse.from(n);
    }
}
