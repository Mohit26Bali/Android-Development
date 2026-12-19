package com.avenir.controller;

import com.avenir.dto.NotificationListResponse;
import com.avenir.service.NotificationService;
import java.util.Map;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

/** The customer's notifications (CUSTOMER only, see SecurityConfig). */
@RestController
@RequestMapping("/api/notifications")
public class NotificationController {

    private final NotificationService service;

    public NotificationController(NotificationService service) {
        this.service = service;
    }

    @GetMapping
    public NotificationListResponse list(Authentication auth) {
        return service.list(auth.getName());
    }

    @PostMapping("/{id}/read")
    public Map<String, String> read(Authentication auth, @PathVariable Long id) {
        service.markRead(auth.getName(), id);
        return Map.of("message", "Marked as read");
    }

    @PostMapping("/read-all")
    public Map<String, String> readAll(Authentication auth) {
        service.markAllRead(auth.getName());
        return Map.of("message", "All marked as read");
    }
}
