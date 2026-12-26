package com.venuehub.controller;

import java.util.List;
import java.util.Map;

import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import com.venuehub.dto.response.NotificationResponse;
import com.venuehub.security.CurrentUser;
import com.venuehub.service.NotificationService;

/** The signed-in person's own messages (newest first, up to 50). */
@RestController
@RequestMapping("/api/v1/notifications")
public class NotificationController {

    private final NotificationService notifications;

    public NotificationController(NotificationService notifications) {
        this.notifications = notifications;
    }

    @GetMapping
    public List<NotificationResponse> mine(@AuthenticationPrincipal Jwt jwt) {
        return notifications.mine(CurrentUser.from(jwt).id());
    }

    @GetMapping("/unread-count")
    public Map<String, Long> unread(@AuthenticationPrincipal Jwt jwt) {
        return Map.of("unread", notifications.unreadCount(CurrentUser.from(jwt).id()));
    }

    @PatchMapping("/{id}/read")
    public NotificationResponse read(@AuthenticationPrincipal Jwt jwt, @PathVariable Long id) {
        return notifications.markRead(id, CurrentUser.from(jwt).id());
    }
}
