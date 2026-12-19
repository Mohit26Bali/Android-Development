package com.avenir.dto;

import java.util.List;

/** The latest notifications plus how many are still unread (for the bell badge). */
public record NotificationListResponse(
        long unreadCount,
        List<NotificationResponse> notifications
) {
}
