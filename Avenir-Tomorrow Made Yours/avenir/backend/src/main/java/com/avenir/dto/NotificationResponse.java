package com.avenir.dto;

import com.avenir.entity.Notification;
import java.time.LocalDateTime;

public record NotificationResponse(
        Long notificationId,
        String type,
        String title,
        String message,
        boolean read,
        LocalDateTime createdAt
) {
    public static NotificationResponse from(Notification n) {
        return new NotificationResponse(n.getNotificationId(), n.getType().name(),
                n.getTitle(), n.getMessage(), n.isRead(), n.getCreatedAt());
    }
}
