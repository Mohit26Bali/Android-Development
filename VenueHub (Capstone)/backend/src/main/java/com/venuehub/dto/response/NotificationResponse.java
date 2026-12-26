package com.venuehub.dto.response;

import java.time.Instant;

import com.venuehub.entity.Notification;

public record NotificationResponse(Long id, String title, String body, Instant createdAt, boolean read) {

    public static NotificationResponse from(Notification n) {
        return new NotificationResponse(n.getId(), n.getTitle(), n.getBody(), n.getCreatedAt(), n.getReadAt() != null);
    }
}
